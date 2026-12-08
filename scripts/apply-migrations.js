#!/usr/bin/env node
/**
 * Show D1 migrations, or apply them to the local wrangler database only.
 *
 *   node scripts/apply-migrations.js
 *   node scripts/apply-migrations.js --local
 *
 * Production is applied by hand. This script exits if you pass --remote.
 * The printed commands are for the owner to review and run themselves.
 */
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const root = path.join(__dirname, "..");
const dir = path.join(root, "migrations");
const files = fs.readdirSync(dir).filter((name) => name.endsWith(".sql")).sort();
const local = process.argv.includes("--local");

if (process.argv.includes("--remote") || process.argv.includes("--production")) {
  console.error("Refusing to run migrations against a remote or production D1 database.");
  console.error("Review the commands below and run them yourself if you intend to.");
  process.exit(1);
}

const npx = process.platform === "win32" ? "npx.cmd" : "npx";

if (!local) {
  console.log("Review these commands, then run them yourself against the intended D1 database:");
  console.log("");
}

for (const file of files) {
  const sqlPath = path.join(dir, file);
  const rel = path.relative(root, sqlPath);
  if (!local) {
    console.log(`npx wrangler d1 execute agenthub-db --remote --file=${rel}`);
    continue;
  }
  console.log(`Applying locally: ${rel}`);
  execFileSync(npx, ["wrangler", "d1", "execute", "agenthub-db", "--local", `--file=${sqlPath}`], {
    cwd: root,
    stdio: "inherit",
  });
}

if (!local) {
  console.log("");
  console.log("Nothing was executed. Pass --local to apply these files to the local wrangler D1 database.");
  console.log("Apply migration 0004_rate_limits.sql before deploying the worker that reads rate_limits.");
}
