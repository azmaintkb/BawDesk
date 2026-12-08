const fs = require("fs");
const path = require("path");

async function verifyContract({ chainId, address, contractIdentifier, buildInfo }) {
  const compilerVersion = buildInfo.solcLongVersion;
  const stdJsonInput = buildInfo.input;

  console.log(`\nVerifying ${contractIdentifier} at ${address} (chain ${chainId}, solc ${compilerVersion})...`);

  const res = await fetch(`https://sourcify.dev/server/v2/verify/${chainId}/${address}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      stdJsonInput,
      compilerVersion,
      contractIdentifier,
    }),
  });

  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    json = { raw: text };
  }
  console.log(`  HTTP ${res.status}:`, JSON.stringify(json));

  if (json.verificationId) {
    for (let i = 0; i < 20; i++) {
      await new Promise((r) => setTimeout(r, 2000));
      const poll = await fetch(`https://sourcify.dev/server/v2/verify/${json.verificationId}`).then((r) => r.json());
      if (poll.isJobCompleted) {
        console.log(`  Job completed:`, JSON.stringify(poll));
        return poll;
      }
    }
  }
  return json;
}

async function main() {
  const root = path.join(__dirname, "..");
  const manifest = JSON.parse(fs.readFileSync(path.join(root, "deployments", "bscMainnet.json"), "utf8"));
  const buildDir = path.join(root, "artifacts", "build-info");
  const buildFiles = fs
    .readdirSync(buildDir)
    .filter((f) => f.endsWith(".json"))
    .sort((a, b) => fs.statSync(path.join(buildDir, a)).mtimeMs - fs.statSync(path.join(buildDir, b)).mtimeMs);

  let targetBuild = null;
  for (let i = buildFiles.length - 1; i >= 0; i--) {
    const info = JSON.parse(fs.readFileSync(path.join(buildDir, buildFiles[i]), "utf8"));
    if (info.input && info.input.sources && info.input.sources["contracts/AgentHubRegistry.sol"]) {
      targetBuild = info;
      break;
    }
  }
  if (!targetBuild) throw new Error("No build-info found containing contracts/AgentHubRegistry.sol");

  await verifyContract({
    chainId: 56,
    address: manifest.contracts.registry,
    contractIdentifier: "contracts/AgentHubRegistry.sol:AgentHubRegistry",
    buildInfo: targetBuild,
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
