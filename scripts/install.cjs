const fs = require("node:fs"),
  home = require("node:os").homedir(),
  dir = home + "/Library/Application Support/Antigravity Chrome MCP";
const remove = process.argv.includes("--remove");
if (!remove) {
  fs.mkdirSync(dir, { recursive: true });
  const root = __dirname + "/..";
  fs.copyFileSync(root + "/src/server.cjs", dir + "/server.cjs");
  fs.cpSync(root + "/node_modules/playwright-core", dir + "/node_modules/playwright-core", { recursive: true });
}
if (!remove) {
  const root = home + "/.gemini/";
  for (const [app, folder] of [
    ["Antigravity", "config"],
    ["Antigravity IDE", "antigravity-ide"],
  ]) {
    if (
      !["/Applications/", home + "/Applications/"].some((loc) =>
        fs.existsSync(loc + app + ".app"),
      )
    )
      continue;
    if (
      folder === "config" &&
      fs.existsSync(root + "antigravity/mcp_config.json")
    )
      continue;
    fs.mkdirSync(root + folder, { recursive: true });
    const config = root + folder + "/mcp_config.json";
    if (!fs.existsSync(config))
      fs.writeFileSync(config, '{"mcpServers":{}}', {
        flag: "wx",
        mode: 0o600,
      });
  }
}
let count = 0;
const seen = new Set();
for (const app of ["antigravity", "config", "antigravity-ide"]) {
  const path = home + "/.gemini/" + app + "/mcp_config.json";
  if (!fs.existsSync(path)) continue;
  const f = fs.realpathSync(path);
  if (seen.has(f)) continue;
  seen.add(f);
  count++;
  const original = fs.readFileSync(f, "utf8"),
    data = JSON.parse(original);
  const servers = (data.mcpServers ??= {}),
    key = "chrome-control",
    script = dir + "/server.cjs";
  if (remove && !servers[key]) continue;
  if (servers[key] && servers[key].args?.[0] !== script)
    throw Error("Name conflict in " + app);
  if (remove) delete servers[key];
  else
    servers[key] = { command: process.execPath, args: [script, "--cursor-v3.2"] };
  const out = JSON.stringify(data, null, 2) + "\n";
  if (out !== original) {
    fs.writeFileSync(f + ".backup-" + Date.now(), original, {
      mode: 0o600,
      flag: "wx",
    });
    fs.writeFileSync(f + ".tmp-" + process.pid, out, {
      mode: 0o600,
      flag: "wx",
    });
    fs.renameSync(f + ".tmp-" + process.pid, f);
  }
  console.log(app, Object.keys(JSON.parse(fs.readFileSync(f)).mcpServers));
}
if (!count)
  throw Error(
    "No MCP settings found. Open Antigravity MCP settings and save a configuration first, then retry.",
  );
console.log(
  remove
    ? "Unregistered. Restart Antigravity."
    : "Installed. Restart Antigravity.",
);
