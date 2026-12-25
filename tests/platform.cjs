const assert = require("node:assert/strict");
const { locations } = require("../src/platform.cjs");
const win = locations("win32", "C:\\Users\\Test User", { LOCALAPPDATA: "D:\\Local Data" });
assert.equal(win.portFile, "D:\\Local Data\\Google\\Chrome\\User Data\\DevToolsActivePort");
assert.equal(win.serverDir, "D:\\Local Data\\Antigravity Chrome MCP");
assert.equal(locations("win32", "C:\\User", {}).profile,
  "C:\\User\\AppData\\Local\\Antigravity Chrome Control");
assert.equal(locations("darwin", "/user", {}).portFile,
  "/user/Library/Application Support/Google/Chrome/DevToolsActivePort");
assert.equal(locations("linux", "/user", {}).serverDir,
  "/user/.local/share/Antigravity Chrome MCP");
const linux = locations("linux", "/user", { XDG_CONFIG_HOME: "/cfg", XDG_DATA_HOME: "/data" });
assert.equal(linux.portFile, "/cfg/google-chrome/DevToolsActivePort");
assert.equal(linux.profile, "/data/Antigravity Chrome Control");
assert.equal(locations("linux", "/user", { CHROME_CONTROL_USER_DATA_DIR: "/custom" }).portFile,
  "/custom/DevToolsActivePort");
console.log("Platform paths PASS");
