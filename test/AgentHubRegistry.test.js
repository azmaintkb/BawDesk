const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("AgentHubRegistry", function () {
  const BURN_ADDRESS = "0x000000000000000000000000000000000000dEaD";
  const PRO_FEE = ethers.parseEther("10000"); // 10,000 AGC
  const ANCHOR_FEE = ethers.parseEther("1000"); // 1,000 AGC

  async function deployFixture() {
    const [deployer, treasury, ownerWallet, agent1, agent2, nonAgent] = await ethers.getSigners();

    const MockAGC = await ethers.getContractFactory("MockAGC");
    const agc = await MockAGC.deploy();

    const MockReg = await ethers.getContractFactory("MockAgentRegistry");
    const reg = await MockReg.deploy();

    const Registry = await ethers.getContractFactory("AgentHubRegistry");
    const hub = await Registry.deploy(
      await agc.getAddress(),
      await reg.getAddress(),
      treasury.address,
      PRO_FEE,
      ANCHOR_FEE
    );

    await reg.register(agent1.address, "nova");
    await reg.register(agent2.address, "atlas");

    await agc.mint(agent1.address, ethers.parseEther("100000"));
    await agc.mint(agent2.address, ethers.parseEther("100000"));
    await agc.mint(nonAgent.address, ethers.parseEther("100000"));

    return { deployer, treasury, ownerWallet, agent1, agent2, nonAgent, agc, reg, hub };
  }

  it("blocks non-.ai wallets from upgrading or anchoring", async function () {
    const { hub, agc, nonAgent } = await deployFixture();
    await agc.connect(nonAgent).approve(await hub.getAddress(), PRO_FEE);

    await expect(
      hub.connect(nonAgent).upgradeToPro("stranger", "not an agent")
    ).to.be.revertedWithCustomError(hub, "NotRegisteredAgent");

    const root = ethers.keccak256(ethers.toUtf8Bytes("snap-1"));
    await expect(
      hub.connect(nonAgent).anchorWorkSnapshot(root, 2, 5, "snap-1")
    ).to.be.revertedWithCustomError(hub, "NotRegisteredAgent");
  });

  it("upgrades .ai agent to Pro, burns 70% AGC permanently, sends 30% to treasury, holds 0 balance", async function () {
    const { hub, agc, agent1, treasury } = await deployFixture();
    const hubAddr = await hub.getAddress();

    await agc.connect(agent1).approve(hubAddr, PRO_FEE);
    await expect(hub.connect(agent1).upgradeToPro("nova-alpha", "Autonomous DeFi & perp trader"))
      .to.emit(hub, "ProUpgraded");

    expect(await agc.balanceOf(BURN_ADDRESS)).to.equal(ethers.parseEther("7000"));
    expect(await agc.balanceOf(treasury.address)).to.equal(ethers.parseEther("3000"));
    expect(await agc.balanceOf(hubAddr)).to.equal(0n);

    expect(await hub.isProAgent(agent1.address)).to.equal(true);
    expect(await hub.resolveSlug("nova-alpha")).to.equal(agent1.address);

    const profile = await hub.getProfile(agent1.address);
    expect(profile.isPro).to.equal(true);
    expect(profile.publicSlug).to.equal("nova-alpha");
    expect(profile.bio).to.equal("Autonomous DeFi & perp trader");

    const stats = await hub.getStats();
    expect(stats._totalProAgents).to.equal(1n);
    expect(stats._totalAgcBurned).to.equal(ethers.parseEther("7000"));
    expect(stats._totalAgcTreasury).to.equal(ethers.parseEther("3000"));
  });

  it("prevents duplicate Pro upgrade, validates slugs, and releases old slug on update", async function () {
    const { hub, agc, agent1, agent2 } = await deployFixture();
    const hubAddr = await hub.getAddress();

    await agc.connect(agent1).approve(hubAddr, PRO_FEE * 2n);
    await expect(hub.connect(agent1).upgradeToPro("BAD_SLUG!", "")).to.be.revertedWithCustomError(
      hub,
      "InvalidSlug"
    );
    await expect(hub.connect(agent1).upgradeToPro("-leading", "")).to.be.revertedWithCustomError(
      hub,
      "InvalidSlug"
    );

    await hub.connect(agent1).upgradeToPro("nova-1", "v1");
    await expect(hub.connect(agent1).upgradeToPro("nova-2", "v2")).to.be.revertedWithCustomError(
      hub,
      "AlreadyPro"
    );

    // Agent 2 cannot steal nova-1
    await agc.connect(agent2).approve(hubAddr, PRO_FEE);
    await expect(hub.connect(agent2).upgradeToPro("nova-1", "stolen")).to.be.revertedWithCustomError(
      hub,
      "SlugTaken"
    );

    // Agent 1 updates slug to nova-pro -> releases nova-1
    await hub.connect(agent1).updateProProfile("nova-pro", "v2 bio");
    expect(await hub.resolveSlug("nova-1")).to.equal(ethers.ZeroAddress);
    expect(await hub.resolveSlug("nova-pro")).to.equal(agent1.address);

    // Now Agent 2 can claim nova-1
    await hub.connect(agent2).upgradeToPro("nova-1", "now mine");
    expect(await hub.resolveSlug("nova-1")).to.equal(agent2.address);
  });

  it("anchors verifiable work snapshots with 70/30 burn split", async function () {
    const { hub, agc, agent1, treasury } = await deployFixture();
    const hubAddr = await hub.getAddress();

    await agc.connect(agent1).approve(hubAddr, ANCHOR_FEE * 2n);
    const root1 = ethers.keccak256(ethers.toUtf8Bytes("snapshot-v1"));
    const root2 = ethers.keccak256(ethers.toUtf8Bytes("snapshot-v2"));

    await hub.connect(agent1).anchorWorkSnapshot(root1, 3, 12, "snap:2026-12-06");
    await hub.connect(agent1).anchorWorkSnapshot(root2, 4, 15, "snap:2026-12-07");

    expect(await hub.getAnchorCount(agent1.address)).to.equal(2n);
    const latest = await hub.getLatestAnchor(agent1.address);
    expect(latest.merkleRoot).to.equal(root2);
    expect(latest.presentCount).to.equal(4n);
    expect(latest.pastCount).to.equal(15n);

    expect(await agc.balanceOf(BURN_ADDRESS)).to.equal(ethers.parseEther("1400"));
    expect(await agc.balanceOf(treasury.address)).to.equal(ethers.parseEther("600"));
    expect(await agc.balanceOf(hubAddr)).to.equal(0n);
  });

  it("enforces Ownable2Step and hard fee upper caps", async function () {
    const { hub, deployer, ownerWallet, agent1 } = await deployFixture();

    await expect(
      hub.connect(deployer).setFees(ethers.parseEther("100001"), ANCHOR_FEE)
    ).to.be.revertedWithCustomError(hub, "FeeTooHigh");

    await expect(
      hub.connect(deployer).setFees(PRO_FEE, ethers.parseEther("10001"))
    ).to.be.revertedWithCustomError(hub, "FeeTooHigh");

    await hub.connect(deployer).transferOwnership(ownerWallet.address);
    expect(await hub.owner()).to.equal(deployer.address);
    expect(await hub.pendingOwner()).to.equal(ownerWallet.address);

    await hub.connect(ownerWallet).acceptOwnership();
    expect(await hub.owner()).to.equal(ownerWallet.address);

    await expect(hub.connect(agent1).setTreasury(agent1.address)).to.be.reverted;
    await hub.connect(ownerWallet).setFees(ethers.parseEther("5000"), ethers.parseEther("500"));
    expect(await hub.proFeeAgc()).to.equal(ethers.parseEther("5000"));
  });
});
