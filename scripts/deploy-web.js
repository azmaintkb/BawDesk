const path = require("path");
const { execFileSync } = require("child_process");

const rootDir = path.join(__dirname, "..");
const npx = process.platform === "win32" ? "npx.cmd" : "npx";

execFileSync(process.execPath, [path.join("scripts", "build-web.js")], {
  cwd: rootDir,
  stdio: "inherit",
});

// wrangler deploy --prebuilt reads the esbuild output from scripts/build-web.js.
// `npx wrangler` works on Windows, macOS, and Linux. This script does not deploy
// by itself unless you run it; nothing here targets production automatically.
execFileSync(npx, ["wrangler", "deploy", "--prebuilt"], {
  cwd: rootDir,
  stdio: "inherit",
});
