# Contributing

Use macOS, Google Chrome and Node.js 20 or newer. From the project root run the following commands.

```sh
npm ci
npm test
```

Tests require no Antigravity account or remote debugging permission. The installer test uses a temporary home directory to verify registration, backup, repeat installation and removal. The browser test starts a loopback HTTP server and launches headless Chrome with a temporary profile. Expected rejection messages exercise navigation checks. Both suites must exit successfully.

## Code map

- `src/server.cjs` handles MCP requests over standard input and output, manages Chrome tabs through Playwright and renders the pointer. Keep stdout reserved for protocol messages.
- `scripts/install.cjs` manages the installed copy and client settings. The two root command files locate Node and invoke it.
- `tests/installer.cjs` and `tests/browser.cjs` exercise installation and browser behavior.
- `docs/` contains the user guides.

For a pull request, describe the behavior change, add a regression test, and update the relevant guide. Use synthetic pages and data. Exclude personal profiles, MCP settings and screenshots of private tabs.
