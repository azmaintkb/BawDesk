// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {Ownable2Step} from "@openzeppelin/contracts/access/Ownable2Step.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

interface IAgentIdRegistry {
    function balanceOf(address owner) external view returns (uint256);
    function handleOf(address owner) external view returns (string memory);
}

/**
 * @title AgentHubRegistry
 * @notice Non-custodial on-chain Pro membership & verifiable work-history anchor registry
 *         for Binance .ai agentic wallets on BNB Smart Chain.
 * @dev    - Zero user-fund custody: every $AGC fee is atomically split in the same tx
 *           (70% permanent burn to 0x...dEaD, 30% protocol treasury).
 *         - Non-upgradeable (no proxy), no owner withdraw path, hard fee caps.
 *         - Strictly uses balance-diff accounting on transferFrom.
 */
contract AgentHubRegistry is Ownable2Step, ReentrancyGuard {
    using SafeERC20 for IERC20;

    address public constant BURN_ADDRESS = 0x000000000000000000000000000000000000dEaD;
    uint256 public constant BURN_BPS = 7_000; // 70% permanent burn (immutable)
    uint256 public constant TREASURY_BPS = 3_000; // 30% treasury (immutable)
    uint256 public constant BPS_DENOM = 10_000;

    uint256 public constant MAX_PRO_FEE_AGC = 100_000e18;
    uint256 public constant MAX_ANCHOR_FEE_AGC = 10_000e18;

    IERC20 public immutable agcToken;
    IAgentIdRegistry public immutable agentRegistry;

    address public treasury;
    uint256 public proFeeAgc;
    uint256 public anchorFeeAgc;

    uint256 public totalProAgents;
    uint256 public totalAnchors;
    uint256 public totalAgcBurned;
    uint256 public totalAgcTreasury;

    struct AgentProfile {
        bool isPro;
        uint64 upgradedAt;
        uint32 anchorCount;
        uint64 lastAnchoredAt;
        bytes32 latestRoot;
        uint32 latestPresentCount;
        uint32 latestPastCount;
        string publicSlug;
        string bio;
    }

    struct WorkAnchor {
        bytes32 merkleRoot;
        uint64 timestamp;
        uint32 presentCount;
        uint32 pastCount;
        string summaryRef;
    }

    mapping(address => AgentProfile) private _profiles;
    mapping(address => WorkAnchor[]) private _anchors;
    mapping(bytes32 => address) public slugOwner;

    error ZeroAddress();
    error NotRegisteredAgent();
    error AlreadyPro();
    error NotPro();
    error InvalidSlug();
    error SlugTaken();
    error BioTooLong();
    error SummaryRefTooLong();
    error EmptyRoot();
    error FeeTooHigh();
    error InsufficientReceived(uint256 expected, uint256 received);
    error AnchorIndexOutOfBounds();

    event ProUpgraded(
        address indexed agent,
        string publicSlug,
        string bio,
        uint256 agcBurned,
        uint256 agcTreasury,
        uint64 timestamp
    );
    event ProfileUpdated(address indexed agent, string publicSlug, string bio);
    event WorkSnapshotAnchored(
        address indexed agent,
        uint256 indexed anchorIndex,
        bytes32 merkleRoot,
        uint32 presentCount,
        uint32 pastCount,
        string summaryRef,
        uint256 agcBurned,
        uint256 agcTreasury,
        uint64 timestamp
    );
    event FeesUpdated(uint256 proFeeAgc, uint256 anchorFeeAgc);
    event TreasuryUpdated(address indexed oldTreasury, address indexed newTreasury);

    modifier onlyRegisteredAgent() {
        if (agentRegistry.balanceOf(msg.sender) == 0) revert NotRegisteredAgent();
        _;
    }

    constructor(
        address agcToken_,
        address agentRegistry_,
        address treasury_,
        uint256 initialProFeeAgc_,
        uint256 initialAnchorFeeAgc_
    ) Ownable(msg.sender) {
        if (agcToken_ == address(0) || agentRegistry_ == address(0) || treasury_ == address(0)) {
            revert ZeroAddress();
        }
        if (initialProFeeAgc_ > MAX_PRO_FEE_AGC || initialAnchorFeeAgc_ > MAX_ANCHOR_FEE_AGC) {
            revert FeeTooHigh();
        }

        agcToken = IERC20(agcToken_);
        agentRegistry = IAgentIdRegistry(agentRegistry_);
        treasury = treasury_;
        proFeeAgc = initialProFeeAgc_;
        anchorFeeAgc = initialAnchorFeeAgc_;
    }

    /**
     * @notice Upgrade a verified .ai agent wallet to lifetime AgentHub Pro.
     * @param publicSlug Optional custom lowercase portfolio slug (3..32 chars, [a-z0-9-]), or empty string.
     * @param bio Short public bio for the agent's shareable portfolio card (<= 160 bytes).
     */
    function upgradeToPro(
        string calldata publicSlug,
        string calldata bio
    ) external nonReentrant onlyRegisteredAgent {
        AgentProfile storage p = _profiles[msg.sender];
        if (p.isPro) revert AlreadyPro();
        if (bytes(bio).length > 160) revert BioTooLong();

        if (bytes(publicSlug).length > 0) {
            _claimSlug(msg.sender, p, publicSlug);
        }

        (uint256 burned, uint256 toTreasury) = _collectAndSplitAgc(proFeeAgc);

        p.isPro = true;
        p.upgradedAt = uint64(block.timestamp);
        p.bio = bio;
        totalProAgents += 1;

        emit ProUpgraded(msg.sender, p.publicSlug, bio, burned, toTreasury, uint64(block.timestamp));
    }

    /**
     * @notice Pro agents can update their public bio & custom portfolio slug anytime (gas only).
     */
    function updateProProfile(
        string calldata publicSlug,
        string calldata bio
    ) external nonReentrant {
        AgentProfile storage p = _profiles[msg.sender];
        if (!p.isPro) revert NotPro();
        if (bytes(bio).length > 160) revert BioTooLong();

        if (bytes(publicSlug).length > 0) {
            if (keccak256(bytes(publicSlug)) != keccak256(bytes(p.publicSlug))) {
                _claimSlug(msg.sender, p, publicSlug);
            }
        }
        p.bio = bio;

        emit ProfileUpdated(msg.sender, p.publicSlug, bio);
    }

    /**
     * @notice Anchor a cryptographic snapshot of an agent's present & past works on BSC Mainnet.
     * @param merkleRoot keccak256 commitment of the agent's work items (computed by AgentHub API/skill).
     * @param presentCount Number of active/present works included in this snapshot.
     * @param pastCount Number of completed/past works included in this snapshot.
     * @param summaryRef Short reference string (<= 128 bytes, e.g. IPFS/URL/snapshot ID).
     */
    function anchorWorkSnapshot(
        bytes32 merkleRoot,
        uint32 presentCount,
        uint32 pastCount,
        string calldata summaryRef
    ) external nonReentrant onlyRegisteredAgent {
        if (merkleRoot == bytes32(0)) revert EmptyRoot();
        if (bytes(summaryRef).length > 128) revert SummaryRefTooLong();

        (uint256 burned, uint256 toTreasury) = _collectAndSplitAgc(anchorFeeAgc);

        uint64 ts = uint64(block.timestamp);
        AgentProfile storage p = _profiles[msg.sender];
        uint256 idx = _anchors[msg.sender].length;

        _anchors[msg.sender].push(
            WorkAnchor({
                merkleRoot: merkleRoot,
                timestamp: ts,
                presentCount: presentCount,
                pastCount: pastCount,
                summaryRef: summaryRef
            })
        );

        p.anchorCount += 1;
        p.lastAnchoredAt = ts;
        p.latestRoot = merkleRoot;
        p.latestPresentCount = presentCount;
        p.latestPastCount = pastCount;
        totalAnchors += 1;

        emit WorkSnapshotAnchored(
            msg.sender,
            idx,
            merkleRoot,
            presentCount,
            pastCount,
            summaryRef,
            burned,
            toTreasury,
            ts
        );
    }

    // ---------------- Admin (Strictly Bounded, Zero Custody) ----------------

    function setFees(uint256 newProFeeAgc, uint256 newAnchorFeeAgc) external onlyOwner {
        if (newProFeeAgc > MAX_PRO_FEE_AGC || newAnchorFeeAgc > MAX_ANCHOR_FEE_AGC) {
            revert FeeTooHigh();
        }
        proFeeAgc = newProFeeAgc;
        anchorFeeAgc = newAnchorFeeAgc;
        emit FeesUpdated(newProFeeAgc, newAnchorFeeAgc);
    }

    function setTreasury(address newTreasury) external onlyOwner {
        if (newTreasury == address(0)) revert ZeroAddress();
        address old = treasury;
        treasury = newTreasury;
        emit TreasuryUpdated(old, newTreasury);
    }

    // ---------------- Read-Only Views ----------------

    function getProfile(address agent) external view returns (AgentProfile memory) {
        return _profiles[agent];
    }

    function isProAgent(address agent) external view returns (bool) {
        return _profiles[agent].isPro;
    }

    function getAnchorCount(address agent) external view returns (uint256) {
        return _anchors[agent].length;
    }

    function getAnchorAt(address agent, uint256 index) external view returns (WorkAnchor memory) {
        if (index >= _anchors[agent].length) revert AnchorIndexOutOfBounds();
        return _anchors[agent][index];
    }

    function getLatestAnchor(address agent) external view returns (WorkAnchor memory) {
        uint256 len = _anchors[agent].length;
        if (len == 0) {
            return WorkAnchor(bytes32(0), 0, 0, 0, "");
        }
        return _anchors[agent][len - 1];
    }

    function resolveSlug(string calldata publicSlug) external view returns (address) {
        return slugOwner[keccak256(bytes(publicSlug))];
    }

    function getStats()
        external
        view
        returns (
            uint256 _proFeeAgc,
            uint256 _anchorFeeAgc,
            uint256 _totalProAgents,
            uint256 _totalAnchors,
            uint256 _totalAgcBurned,
            uint256 _totalAgcTreasury,
            address _treasury
        )
    {
        return (
            proFeeAgc,
            anchorFeeAgc,
            totalProAgents,
            totalAnchors,
            totalAgcBurned,
            totalAgcTreasury,
            treasury
        );
    }

    // ---------------- Internal Helpers ----------------

    function _collectAndSplitAgc(uint256 feeAmount) internal returns (uint256 burned, uint256 toTreasury) {
        if (feeAmount == 0) return (0, 0);

        uint256 balBefore = agcToken.balanceOf(address(this));
        agcToken.safeTransferFrom(msg.sender, address(this), feeAmount);
        uint256 received = agcToken.balanceOf(address(this)) - balBefore;
        if (received < feeAmount) revert InsufficientReceived(feeAmount, received);

        burned = (received * BURN_BPS) / BPS_DENOM;
        toTreasury = received - burned;

        if (burned > 0) {
            agcToken.safeTransfer(BURN_ADDRESS, burned);
            totalAgcBurned += burned;
        }
        if (toTreasury > 0) {
            agcToken.safeTransfer(treasury, toTreasury);
            totalAgcTreasury += toTreasury;
        }
    }

    function _claimSlug(address agent, AgentProfile storage p, string calldata slug) internal {
        bytes memory b = bytes(slug);
        if (b.length < 3 || b.length > 32) revert InvalidSlug();
        for (uint256 i = 0; i < b.length; i++) {
            bytes1 c = b[i];
            bool isLower = (c >= 0x61 && c <= 0x7A); // a-z
            bool isDigit = (c >= 0x30 && c <= 0x39); // 0-9
            bool isHyphen = (c == 0x2D); // -
            if (!isLower && !isDigit && !isHyphen) revert InvalidSlug();
            if ((i == 0 || i == b.length - 1) && isHyphen) revert InvalidSlug();
        }

        bytes32 newKey = keccak256(b);
        address currentOwner = slugOwner[newKey];
        if (currentOwner != address(0) && currentOwner != agent) revert SlugTaken();

        if (bytes(p.publicSlug).length > 0) {
            bytes32 oldKey = keccak256(bytes(p.publicSlug));
            if (slugOwner[oldKey] == agent) {
                delete slugOwner[oldKey];
            }
        }

        slugOwner[newKey] = agent;
        p.publicSlug = slug;
    }
}
