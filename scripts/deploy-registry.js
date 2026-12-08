const fs = require("fs");
const path = require("path");
const { ethers } = require("hardhat");

const AGC_TOKEN = "0x63dea5aCdbE1F27c968907D08610A5f0A0284bA6";
const AGENT_REGISTRY = "0x60B9262456dE011F7d15a54CdD8c48bAaa8B022F";
const MAIN_OWNER_TREASURY = "0x7A36eD2ddA7f41211e1f9F1Ef406e3D2B402b95A";

const INITIAL_PRO_FEE_AGC = ethers.parseEther("10000"); // 10,000 AGC (7,000 burned / 3,000 treasury)
const INITIAL_ANCHOR_FEE_AGC = ethers.parseEther("1000"); // 1,000 AGC (700 burned / 300 treasury)

async function main() {
  const [deployer] = await ethers.getSigners();
  const net = await ethers.provider.getNetwork();
  const bal = await ethers.provider.getBalance(deployer.address);

  console.log(`Deploying AgentHubRegistry on chainId=${net.chainId} from ${deployer.address}`);
  console.log(`Deployer BNB balance: ${ethers.formatEther(bal)} BNB`);

  const Factory = await ethers.getContractFactory("AgentHubRegistry");
  const contract = await Factory.deploy(
    AGC_TOKEN,
    AGENT_REGISTRY,
    MAIN_OWNER_TREASURY,
    INITIAL_PRO_FEE_AGC,
    INITIAL_ANCHOR_FEE_AGC
  );
  await contract.waitForDeployment();
  const address = await contract.getAddress();
  const deployTx = contract.deploymentTransaction();
  console.log(`AgentHubRegistry deployed at: ${address} (tx: ${deployTx.hash})`);

  // Initiate Ownable2Step transfer to Main Zerion Owner Wallet
  if (deployer.address.toLowerCase() !== MAIN_OWNER_TREASURY.toLowerCase()) {
    const tx = await contract.transferOwnership(MAIN_OWNER_TREASURY);
    await tx.wait();
    console.log(`Ownable2Step transferOwnership initiated -> ${MAIN_OWNER_TREASURY} (tx: ${tx.hash})`);
  }

  const outDir = path.join(__dirname, "..", "deployments");
  fs.mkdirSync(outDir, { recursive: true });
  const manifest = {
    network: net.chainId === 56n ? "bscMainnet" : `chain-${net.chainId}`,
    chainId: Number(net.chainId),
    deployedAt: new Date().toISOString(),
    deployer: deployer.address,
    treasury: MAIN_OWNER_TREASURY,
    pendingOwner: MAIN_OWNER_TREASURY,
    constants: {
      agcToken: AGC_TOKEN,
      agentRegistry: AGENT_REGISTRY,
      burnAddress: "0x000000000000000000000000000000000000dEaD",
      burnBps: 7000,
      treasuryBps: 3000,
      initialProFeeAgc: "10000",
      initialAnchorFeeAgc: "1000",
    },
    contracts: {
      registry: address,
    },
    txHashes: {
      deploy: deployTx.hash,
    },
  };

  const outPath = path.join(outDir, "bscMainnet.json");
  fs.writeFileSync(outPath, JSON.stringify(manifest, null, 2) + "\n");
  console.log(`Saved deployment manifest to ${outPath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
