# Setup and troubleshooting

Follow the [quick start](../README.md#quick-start) once per user account. If you downloaded GitHub's source ZIP, extract it and run `npm ci` in the folder containing package.json before running `npm run setup`.

## What changes on disk

The installer stages the server and Playwright Core in the `Antigravity Chrome MCP` folder under the data root below. It registers `chrome-control` in existing MCP settings under `~/.gemini/{antigravity,config,antigravity-ide}/mcp_config.json`. If no settings exist, the installer defaults to `~/.gemini/config/mcp_config.json`. Save your MCP settings first if your client uses a different location. Each changed file gets a uniquely named backup alongside it. Keep backups private.

| System | Data root | Default Chrome user data |
| --- | --- | --- |
| Windows | `%LOCALAPPDATA%` | `%LOCALAPPDATA%\Google\Chrome\User Data` |
| Linux | `$XDG_DATA_HOME` or `~/.local/share` | `~/.config/google-chrome` (honors Chrome and XDG config roots) |
| macOS | `~/Library/Application Support` | `~/Library/Application Support/Google/Chrome` |

For custom installs, set `CHROME_CONTROL_USER_DATA_DIR` in the MCP server environment to the absolute directory containing `DevToolsActivePort` for existing mode. For separate mode set `CHROME_CONTROL_EXECUTABLE` to the absolute path of a trusted Chrome executable. Install and run the server in the same desktop session as the browser. Other Chromium builds are unverified.

## Choose a profile

- **Separate** opens a persistent Chrome profile under `Antigravity Chrome Control` in the data root. Explicitly request separate mode on the first call. Cookies can persist across sessions.
- **Existing** is the default. Open `chrome://inspect/#remote-debugging` in Chrome and enable remote debugging. Approve only a connection you initiated. Open https://example.com and ask Antigravity to use chrome_computer_use to find the Example Domain tab and inspect its heading. Disable debugging when finished.

Restart the MCP server before switching profiles.

## Common problems

| Symptom | Next step |
| --- | --- |
| Missing playwright-core | Run `npm ci` in the repository and rerun the installer. |
| No MCP settings found | Open Antigravity's MCP settings, save a configuration, quit and try again. |
| Name conflict | Inspect the existing chrome-control registration. Back up settings before resolving a duplicate. |
| Connection refused | Check the selected mode and Chrome's approval dialog. Restart the server and try again. |
| Tool missing after a Node upgrade | Rerun the installer to refresh the absolute Node executable path, then restart Antigravity. |
| Stale reference | Take a new snapshot on the target tab and use a reference from that snapshot. |

## Update or remove

After updating the source, repeat `npm ci` and `npm run setup`, then restart Antigravity. Changes to the checkout do not update the installed copy automatically.

Run `npm run unregister` from the project root and restart Antigravity. This removes the registration. The installed server, backups and separate browser profile remain on disk. Review any saved browser data before manually removing those folders.

## Upgrading and recovering from 3.3 onward

Quit Antigravity before installing. Each install stages the server and its dependencies in a new directory, checks that the server can list tools and switches the server entry point with a single rename. Older directories are retained locally. If an install reports an error, it attempts to restore changed settings. A power loss can interrupt settings updates across multiple files. Rerun the installer to reconcile them.

To return to the previous server after an upgrade, run `node scripts/install.cjs --rollback` from the checkout and restart Antigravity. This switches the server only. Use the `.backup-*` files next to your settings to recover a previous client configuration if necessary.
