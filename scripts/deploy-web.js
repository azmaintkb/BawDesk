const path = require("path");
const { execFileSync } = require("child_process");

const rootDir = path.join(__dirname, "..");

execFileSync(process.execPath, [path.join("scripts", "build-web.js")], {
  cwd: rootDir,
  stdio: "inherit",
});

// `cloudflare deploy --prebuilt` (the `cf` CLI) uploads the output that
// scripts/build-web.js writes to .cloudflare/output. Plain `wrangler deploy`
// does not accept --prebuilt. shell: true is needed to run a .cmd on Windows.
const cli = process.platform === "win32" ? "cloudflare.cmd" : "cloudflare";
execFileSync(cli, ["deploy", "--prebuilt"], {
  cwd: rootDir,
  stdio: "inherit",
  shell: true,
});