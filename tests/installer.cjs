const assert = require("node:assert/strict");
const fs = require("node:fs");
const { execFileSync } = require("node:child_process");
const home = fs.mkdtempSync(require("node:os").tmpdir() + "/chrome-control-");
const folder = home + "/.gemini/antigravity";
const config = folder + "/mcp_config.json";
const original = { mcpServers: { other: { command: "example" } } };
const read = () => JSON.parse(fs.readFileSync(config, "utf8"));
const run = (name) => execFileSync("/bin/zsh", [__dirname + "/../" + name + ".command"], {
  env: { ...process.env, HOME: home },
});
try {
  fs.mkdirSync(folder, { recursive: true });
  fs.writeFileSync(config, JSON.stringify(original));
  run("Install");
  const installed = read();
  const [server] = installed.mcpServers["chrome-control"].args;
  assert.equal(server, home + "/Library/Application Support/Antigravity Chrome MCP/server.cjs");
  assert.deepEqual(fs.readFileSync(server), fs.readFileSync(__dirname + "/../src/server.cjs"));
  assert.ok(require("node:module").createRequire(server)("playwright-core").chromium);
  run("Install");
  assert.deepEqual(read(), installed);
  assert.equal(fs.readdirSync(folder).filter(f => f.includes(".backup-")).length, 1);
  run("Unregister");
  assert.deepEqual(read(), original);
  console.log("Installer PASS");
} finally {
  fs.rmSync(home, { recursive: true, force: true });
}
