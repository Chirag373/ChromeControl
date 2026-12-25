# Chrome Control for Antigravity

Control Chrome on Windows, Linux and macOS from Antigravity using the `chrome_computer_use` MCP tool. A visible pointer shows where the agent is working. You can inspect a tab, fill a form, or follow a sequence of links and verify the destination.

## Quick start

Install Google Chrome, Node.js 20 or later with npm, and Antigravity or Antigravity IDE. Open Antigravity once, save your MCP settings, then quit it.

If you have the **portable ZIP**, extract the entire folder. Playwright Core is included. Choose the launcher for your system or run `node scripts/install.cjs` on any supported desktop.

| System | Install | Unregister |
| --- | --- | --- |
| Windows | `Install.cmd` | `Unregister.cmd` |
| Linux | `sh Install.sh` | `sh Unregister.sh` |
| macOS | `Install.command` | `Unregister.command` |

For a source checkout or GitHub source archive, run the following commands. Skip the first two if you already opened the project folder.

```sh
git clone https://github.com/Chirag373/ChromeControl.git
cd ChromeControl
npm ci
npm run setup
```

Restart Antigravity. For a first run, try this prompt in a separate browser profile.

> Use chrome_computer_use in separate mode to open https://example.com, inspect the page and verify that the heading says Example Domain.

**Connecting to your usual Chrome profile gives the agent access to signed-in tabs.** Review the [setup guide](docs/setup.md) before enabling remote debugging.

## Documentation

- [Installation, connection modes and removal](docs/setup.md)
- [Tool actions, batch examples and navigation checks](docs/usage.md)
- [Architecture and local tests](CONTRIBUTING.md)
- [Security and reporting](SECURITY.md)

## License and credits

[MIT](LICENSE). Design inspiration came from [Controlium](https://github.com/am-will/controlium) at commit `4d9e6d3`. The server uses [Playwright Core](https://github.com/microsoft/playwright) under its own Apache 2.0 license.
