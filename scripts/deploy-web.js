const path = require("path");
const { execFileSync } = require("child_process");

const rootDir = path.join(__dirname, "..");

execFileSync("node", ["scripts/build-web.js"], {
  cwd: rootDir,
  stdio: "inherit",
});

execFileSync("cloudflare.cmd", ["deploy", "--prebuilt"], {
  cwd: rootDir,
  stdio: "inherit",
  shell: true,
});
