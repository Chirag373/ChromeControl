# Chrome Control for Antigravity

Control Chrome on Windows, Linux and macOS from Antigravity using the `chrome_computer_use` MCP tool. A visible pointer shows where the agent is working. You can inspect a tab, fill a form, or follow a sequence of links and verify the destination.

**[Download Chrome Control v3.3.0 for Windows, Linux and macOS (ZIP)](https://github.com/Chirag373/ChromeControl/releases/download/v3.3.0/ChromeControl-3.3.0-portable.zip)** · [Release notes and SHA-256 checksum](https://github.com/Chirag373/ChromeControl/releases/tag/v3.3.0)

## Install the portable ZIP

The same unsigned ZIP works on all three systems. It includes Playwright Core, so you can skip npm installation.

1. Install Google Chrome, [Node.js 20 or later](https://nodejs.org/), and Antigravity or Antigravity IDE.
2. Open Antigravity once, save your MCP settings, then quit it.
3. Extract the entire ZIP. Open the ChromeControl folder and run the installer for your system.

| System | Install | Unregister |
| --- | --- | --- |
| Windows | Double-click `Install.cmd` | Double-click `Unregister.cmd` |
| Linux | Run `sh Install.sh` | Run `sh Unregister.sh` |
| macOS | Run `zsh Install.command` | Run `zsh Unregister.command` |

You can also run `node scripts/install.cjs` from the extracted folder on any of these systems.

## Try it

Restart Antigravity. For a first run, try this prompt in a separate browser profile.

> Use chrome_computer_use in separate mode to open https://example.com, inspect the page and verify that the heading says Example Domain.

**Connecting to your usual Chrome profile gives the agent access to signed-in tabs.** Review the [setup guide](docs/setup.md) before enabling remote debugging.

## Install from source

For a source checkout or GitHub source archive, run the following commands. Skip the first two if you already opened the project folder.

```sh
git clone https://github.com/Chirag373/ChromeControl.git
cd ChromeControl
npm ci
npm run setup
```

## Documentation

- [Installation, connection modes and removal](docs/setup.md)
- [Tool actions, batch examples and navigation checks](docs/usage.md)
- [Architecture and local tests](CONTRIBUTING.md)
- [Security and reporting](SECURITY.md)

## License and credits

[MIT](LICENSE). Design inspiration came from [Controlium](https://github.com/am-will/controlium) at commit `4d9e6d3`. The server uses [Playwright Core](https://github.com/microsoft/playwright) under its own Apache 2.0 license.
