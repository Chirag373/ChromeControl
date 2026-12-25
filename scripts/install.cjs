const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const { randomUUID } = require("node:crypto");
const home = require("node:os").homedir();
const root = path.resolve(__dirname, "..");
const { serverDir: dir } = require("../src/platform.cjs").locations();
const script = path.join(dir, "server.cjs");
const previous = path.join(dir, "previous.cjs");
const remove = process.argv.includes("--remove");
const key = "chrome-control";
const options = { flag: "wx", mode: 0o600 };

function settings() {
  const base = path.join(home, ".gemini");
  const paths = new Set();
  for (const [folder, app] of [
    ["antigravity", null], ["config", "Antigravity"], ["antigravity-ide", "Antigravity IDE"],
  ]) {
    const file = path.join(base, folder, "mcp_config.json");
    if (fs.existsSync(file)) paths.add(fs.realpathSync(file));
    else if (process.platform === "darwin" && !remove && app && !(folder === "config" && paths.size) &&
      ["/Applications", path.join(home, "Applications")].some(loc =>
        fs.existsSync(path.join(loc, app + ".app")))) paths.add(file);
  }
  if (!remove && !paths.size) paths.add(path.join(base, "config", "mcp_config.json"));
  if (!paths.size) throw Error("No MCP settings found. Save Antigravity MCP settings first.");
  const changes = [];
  for (const file of paths) {
    const original = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : null;
    const data = JSON.parse(original ?? "{}");
    if (!data || typeof data !== "object" || Array.isArray(data))
      throw Error("Invalid MCP configuration");
    const servers = data.mcpServers ??= {};
    if (typeof servers !== "object" || Array.isArray(servers))
      throw Error("Invalid MCP server list");
    if (remove && !Object.hasOwn(servers, key)) continue;
    if (Object.hasOwn(servers, key) && servers[key]?.args?.[0] !== script)
      throw Error("Name conflict in MCP settings");
    if (remove) delete servers[key];
    else servers[key] = { command: process.execPath, args: [script, "--cursor-v3.3"] };
    const out = JSON.stringify(data, null, 2) + "\n";
    if (out !== original) changes.push({ file, original, out });
  }
  return changes;
}

function replace(file, write) {
  const temp = file + ".tmp-" + randomUUID();
  try {
    write(temp);
    fs.renameSync(temp, file);
  } finally {
    fs.rmSync(temp, { force: true });
  }
}

function stage() {
  fs.mkdirSync(dir, { recursive: true });
  const release = fs.mkdtempSync(path.join(dir, "release-"));
  try {
    fs.cpSync(path.join(root, "src"), release, { recursive: true });
    const dep = "node_modules/playwright-core";
    fs.cpSync(path.join(root, dep), path.join(release, dep), { recursive: true });
    const entry = path.join(release, "server.cjs");
    const output = execFileSync(process.execPath, [entry], {
      input: '{"id":1,"method":"tools/list"}\n', encoding: "utf8", timeout: 15000,
    });
    if (JSON.parse(output).result?.tools?.[0]?.name !== "chrome_computer_use")
      throw Error("Staged server failed its startup check");
    return entry;
  } catch (err) {
    fs.rmSync(release, { recursive: true, force: true });
    throw err;
  }
}

function install() {
  const changes = settings();
  const entry = remove ? null : stage();
  const applied = [];
  try {
    if (entry && fs.existsSync(script)) {
      // Migrate older symlink installs without requiring Windows symlink privileges.
      if (fs.lstatSync(script).isSymbolicLink()) activate(previous, fs.realpathSync(script));
      else replace(previous, temp => fs.copyFileSync(script, temp));
    }
    for (const change of changes) {
      const { file, original, out } = change;
      fs.mkdirSync(path.dirname(file), { recursive: true });
      if ((fs.existsSync(file) ? fs.readFileSync(file, "utf8") : null) !== original)
        throw Error("MCP settings changed during installation");
      if (original !== null)
        fs.writeFileSync(file + ".backup-" + randomUUID(), original, options);
      replace(file, temp => fs.writeFileSync(temp, out, options));
      applied.push(change);
    }
    // One rename activates all modules and dependencies together.
    if (entry) activate(script, entry);
  } catch (err) {
    for (const { file, original, out } of applied.reverse()) {
      if (fs.readFileSync(file, "utf8") !== out) continue;
      if (original === null) fs.unlinkSync(file);
      else replace(file, temp => fs.writeFileSync(temp, original, options));
    }
    if (entry) fs.rmSync(path.dirname(entry), { recursive: true, force: true });
    throw err;
  }
}

function activate(file, entry) {
  const launcher = "require(" + JSON.stringify(entry) + ");\n";
  replace(file, temp => fs.writeFileSync(temp, launcher, options));
}

if (process.argv.includes("--rollback")) {
  replace(script, temp => fs.copyFileSync(previous, temp));
  console.log("Previous server restored. Restart Antigravity.");
} else {
  install();
  console.log(remove ? "Unregistered. Restart Antigravity." : "Installed. Restart Antigravity.");
}
