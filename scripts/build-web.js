const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });

const esbuild = require("esbuild");

const D1_ID = process.env.AGENTHUB_D1_ID || "3cad785b-b605-4ffc-aa65-f98cd8fcee08";

async function main() {
  const root = path.join(__dirname, "..");
  const outDir = path.join(root, ".cloudflare", "output", "v0");
  const workerDir = path.join(outDir, "workers", "default");
  const bundleDir = path.join(workerDir, "bundle");
  const assetsDir = path.join(workerDir, "assets");
  const webDir = path.join(root, "web");

  // Enforce pinned /skill.md SHA-256 consistency across config.js, worker/index.mjs, and llms.txt
  const skillSha = crypto
    .createHash("sha256")
    .update(fs.readFileSync(path.join(webDir, "skill.md")))
    .digest("hex");
  const cfgSrc = fs.readFileSync(path.join(webDir, "config.js"), "utf8");
  const wrkSrc = fs.readFileSync(path.join(root, "worker", "index.mjs"), "utf8");
  if (!cfgSrc.includes(skillSha) || !wrkSrc.includes(skillSha)) {
    throw new Error(`Pinned skill.md SHA-256 mismatch! Actual web/skill.md SHA-256 is ${skillSha}`);
  }

  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(bundleDir, { recursive: true });
  fs.mkdirSync(assetsDir, { recursive: true });

  await esbuild.build({
    entryPoints: [path.join(root, "worker", "index.mjs")],
    bundle: true,
    format: "esm",
    platform: "browser",
    target: "es2022",
    mainFields: ["browser", "module", "main"],
    conditions: ["workerd", "worker", "browser", "module", "default"],
    minify: true,
    outfile: path.join(bundleDir, "index.mjs"),
    nodePaths: [path.join(root, "node_modules")],
  });

  fs.writeFileSync(
    path.join(outDir, "config.json"),
    JSON.stringify({ buildContext: { isPreview: false } }, null, 2)
  );

  fs.writeFileSync(
    path.join(workerDir, "worker.config.json"),
    JSON.stringify(
      {
        name: "bawdesk",
        compatibilityDate: "2026-12-01",
        compatibilityFlags: ["nodejs_compat"],
        workersDev: true,
        domains: ["bawdesk.xyz", "www.bawdesk.xyz"],
        env: {
          DB: {
            type: "d1",
            id: D1_ID,
            name: "agenthub-db",
          },
        },
        assets: {
          runWorkerFirst: ["/api/*"],
        },
        manifest: {
          type: "complete",
          mainModule: "index.mjs",
          modules: {
            "index.mjs": { type: "esm" },
          },
        },
      },
      null,
      2
    )
  );

  for (const entry of fs.readdirSync(webDir)) {
    const src = path.join(webDir, entry);
    const dst = path.join(assetsDir, entry);
    if (fs.statSync(src).isFile()) {
      fs.copyFileSync(src, dst);
    }
  }

  const workerBytes = fs.statSync(path.join(bundleDir, "index.mjs")).size;
  console.log(`Built AgentHub Worker (${(workerBytes / 1024).toFixed(1)} KiB) + static assets at:`, outDir);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
