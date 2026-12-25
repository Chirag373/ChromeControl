const path = require("node:path");
const os = require("node:os");

function locations(platform = process.platform, home = os.homedir(), env = process.env) {
  const paths = platform === "win32" ? path.win32 : path.posix;
  const join = paths.join;
  const absolute = (value, fallback) =>
    value && paths.isAbsolute(value) ? value : fallback;
  let data, chrome;
  if (platform === "win32") {
    data = absolute(env.LOCALAPPDATA, join(home, "AppData", "Local"));
    chrome = join(data, "Google", "Chrome", "User Data");
  } else if (platform === "darwin") {
    data = join(home, "Library", "Application Support");
    chrome = join(data, "Google", "Chrome");
  } else {
    data = absolute(env.XDG_DATA_HOME, join(home, ".local", "share"));
    const config = absolute(env.XDG_CONFIG_HOME, join(home, ".config"));
    chrome = join(absolute(env.CHROME_CONFIG_HOME, config), "google-chrome");
  }
  return {
    serverDir: join(data, "Antigravity Chrome MCP"),
    profile: join(data, "Antigravity Chrome Control"),
    portFile: join(absolute(env.CHROME_CONTROL_USER_DATA_DIR, chrome), "DevToolsActivePort"),
  };
}

module.exports = { locations };
