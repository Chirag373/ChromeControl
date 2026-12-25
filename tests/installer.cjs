const assert = require("node:assert/strict");
const fs = require("node:fs");
const { execFileSync } = require("node:child_process");
const home = fs.mkdtempSync(require("node:os").tmpdir() + "/chrome-control-");
const folder = home + "/.gemini/antigravity";
const config = folder + "/mcp_config.json";
const original = { mcpServers: { other: { command: "example" } } };
const read = () => JSON.parse(fs.readFileSync(config, "utf8"));
const path = require("node:path");
const installer = path.resolve(__dirname, "../scripts/install.cjs");
const env = {
  ...process.env, HOME: home, USERPROFILE: home,
  LOCALAPPDATA: path.join(home, "local"), XDG_DATA_HOME: path.join(home, "data"),
};
const run = (...args) => execFileSync(process.execPath, [installer, ...args], {
  env, stdio: "pipe",
});
try {
  fs.mkdirSync(folder, { recursive: true });
  fs.writeFileSync(config, JSON.stringify(original));
  run();
  const installed = read();
  const [server] = installed.mcpServers["chrome-control"].args;
  const { serverDir } = require("../src/platform.cjs").locations(process.platform, home, env);
  assert.equal(server, path.join(serverDir, "server.cjs"));
  const current = () => fs.readFileSync(server, "utf8");
  const initial = current();
  const output = execFileSync(process.execPath, [server], {
    env, input: '{"id":1,"method":"tools/list"}\n', encoding: "utf8",
  });
  assert.equal(JSON.parse(output).result.tools[0].name, "chrome_computer_use");
  const other = home + "/.gemini/config";
  fs.mkdirSync(other, { recursive: true });
  const conflict = other + "/mcp_config.json";
  fs.writeFileSync(conflict, JSON.stringify({mcpServers: {"chrome-control": {args:["other"]}}}));
  assert.throws(() => run(), /Name conflict/);
  assert.equal(current(), initial);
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
    { env, stdio: "pipe" }
  ), /Activation failed/);
  assert.equal(current(), initial);
  assert.equal(fs.readFileSync(conflict, "utf8"), "{}");
  run();
  assert.notEqual(current(), initial);
  run("--rollback");
  assert.equal(current(), initial);
  assert.deepEqual(read(), installed);
  assert.equal(fs.readdirSync(folder).filter(f => f.includes(".backup-")).length, 1);
  run("--remove");
  assert.deepEqual(read(), original);
  console.log("Installer PASS");
} finally {
  fs.rmSync(home, { recursive: true, force: true });
}
