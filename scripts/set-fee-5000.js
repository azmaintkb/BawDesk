const { ethers } = require("hardhat");

const REGISTRY = "0xf0385f3Cd1fAe51Fa754bFEddB3Bba5ea3b56200";
const NEW_PRO_FEE = ethers.parseEther("5000"); // 5,000 AGC (3,500 burned / 1,500 treasury)
const NEW_ANCHOR_FEE = ethers.parseEther("1000"); // 1,000 AGC

async function main() {
  const [signer] = await ethers.getSigners();
  console.log("Calling setFees from:", signer.address);
  const hub = await ethers.getContractAt("AgentHubRegistry", REGISTRY, signer);
  const before = await hub.getStats();
  console.log("Before proFeeAgc:", ethers.formatEther(before._proFeeAgc), "AGC");

  const tx = await hub.setFees(NEW_PRO_FEE, NEW_ANCHOR_FEE);
  console.log("setFees tx:", tx.hash);
  await tx.wait();

  const after = await hub.getStats();
  console.log("After proFeeAgc:", ethers.formatEther(after._proFeeAgc), "AGC");
  console.log("After anchorFeeAgc:", ethers.formatEther(after._anchorFeeAgc), "AGC");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
