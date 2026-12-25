const assert = require("node:assert/strict");
const fs = require("node:fs");
const { execFileSync } = require("node:child_process");
const home = fs.mkdtempSync(require("node:os").tmpdir() + "/chrome-control-");
const folder = home + "/.gemini/antigravity";
const config = folder + "/mcp_config.json";
const original = { mcpServers: { other: { command: "example" } } };
const read = () => JSON.parse(fs.readFileSync(config, "utf8"));
const run = (name) => execFileSync("/bin/zsh", [__dirname + "/../" + name + ".command"], {
  env: { ...process.env, HOME: home }, stdio: "pipe",
});
try {
  fs.mkdirSync(folder, { recursive: true });
  fs.writeFileSync(config, JSON.stringify(original));
  run("Install");
  const installed = read();
  const [server] = installed.mcpServers["chrome-control"].args;
  assert.equal(server, home + "/Library/Application Support/Antigravity Chrome MCP/server.cjs");
  assert.deepEqual(fs.readFileSync(server), fs.readFileSync(__dirname + "/../src/server.cjs"));
  assert.ok(require("node:module").createRequire(fs.realpathSync(server))("playwright-core").chromium);
  const initial = fs.realpathSync(server);
  const other = home + "/.gemini/config";
  fs.mkdirSync(other, { recursive: true });
  const conflict = other + "/mcp_config.json";
  fs.writeFileSync(conflict, JSON.stringify({mcpServers: {"chrome-control": {args:["other"]}}}));
  assert.throws(() => run("Install"), /Name conflict/);
  assert.equal(fs.realpathSync(server), initial);
  assert.deepEqual(read(), installed);
  fs.writeFileSync(conflict, "{}");
  // Simulate a failed atomic rename after the second config has been written.
  const fault = home + "/fail-activation.cjs";
  fs.writeFileSync(fault, `
    const fs = require("node:fs");
    const rename = fs.renameSync;
    fs.renameSync = (from, to) => {
      if (to === ${JSON.stringify(server)}) throw Error("Activation failed");
      return rename(from, to);
    };
  `);
  assert.throws(() => execFileSync(process.execPath,
    ["--require", fault, __dirname + "/../scripts/install.cjs"],
    { env: { ...process.env, HOME: home }, stdio: "pipe" }
  ), /Activation failed/);
  assert.equal(fs.realpathSync(server), initial);
  assert.equal(fs.readFileSync(conflict, "utf8"), "{}");
  run("Install");
  assert.notEqual(fs.realpathSync(server), initial);
  execFileSync(process.execPath, [__dirname + "/../scripts/install.cjs", "--rollback"], {
    env: { ...process.env, HOME: home }, stdio: "pipe",
  });
  assert.equal(fs.realpathSync(server), initial);
  assert.deepEqual(read(), installed);
  assert.equal(fs.readdirSync(folder).filter(f => f.includes(".backup-")).length, 1);
  run("Unregister");
  assert.deepEqual(read(), original);
  console.log("Installer PASS");
} finally {
  fs.rmSync(home, { recursive: true, force: true });
}
