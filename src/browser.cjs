const { chromium } = require("playwright-core"),
  fs = require("node:fs"),
  home = require("node:os").homedir();
const base = home + "/Library/Application Support/",
  test = process.argv.includes("--test");
let ctx,
  remote,
  next = 1;
const tabs = new Map();
async function connect(mode) {
  if (ctx) {
    if (
      !test &&
      ((mode === "existing" && !remote) || (mode === "separate" && remote))
    )
      throw Error(
        "Session mode mismatch. Restart the MCP server to switch profiles.",
      );
    return;
  }
  if (mode !== "separate" && !test) {
    try {
      const [port, path] = fs
        .readFileSync(base + "Google/Chrome/DevToolsActivePort", "utf8")
        .trim()
        .split(/\r?\n/);
      if (!/^\d+$/.test(port) || !/^\/devtools\/browser\/[\w-]+$/.test(path))
        throw Error();
      remote = await chromium.connectOverCDP("ws://127.0.0.1:" + port + path, {
        timeout: 45000,
        noDefaults: true,
      });
      ctx = remote.contexts()[0];
    } catch {
      if (mode !== "separate")
        throw Error(
          "Allow the Chrome connection in chrome://inspect/#remote-debugging and retry, or use separate mode.",
        );
    }
  }
  if (!ctx)
    ctx = await chromium.launchPersistentContext(
      test ? "" : base + "Antigravity Chrome Control",
      { channel: "chrome", headless: test, viewport: null, timeout: 20000 },
    );
  ctx.once("close", () => {
    ctx = remote = undefined;
    tabs.clear();
  });
}
function sync() {
  for (const [id, p] of tabs) if (p.isClosed()) tabs.delete(id);
  for (const p of ctx.pages())
    if (![...tabs.values()].includes(p)) tabs.set(next++, p);
}

async function shutdown() {
  if (ctx && !remote) await ctx.close();
}
module.exports = {
  connect, sync, tabs, shutdown,
  get context() { return ctx; },
  get remote() { return remote; },
};
