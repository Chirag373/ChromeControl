# Contributing

Use Windows, Linux or macOS, Google Chrome and Node.js 20 or newer. From the project root run the following commands.

```sh
npm ci
npm test
```

Tests require no Antigravity account or remote debugging permission. The installer test uses a temporary home directory to verify registration, backup, repeat installation and removal. The browser test starts a loopback HTTP server and launches headless Chrome with a temporary profile. Expected rejection messages exercise navigation checks. Both suites must exit successfully.

## Code map

- `src/server.cjs` handles MCP requests over standard input and output. The tool schema lives in `src/schema.cjs`. Keep stdout reserved for protocol messages.
- `src/browser.cjs` owns the Playwright session. `src/actions.cjs` dispatches individual actions and `src/batch.cjs` validates sequences and navigation.
- `src/safety.cjs` checks input targets and redacts URL details. `src/overlay.cjs` renders the pointer and batch panel.
- `scripts/install.cjs` manages the installed copy and client settings. The platform launchers invoke the same Node installer. Platform paths live in `src/platform.cjs`.
- `tests/installer.cjs` and `tests/browser.cjs` exercise installation and browser behavior.
- `docs/` contains the user guides.

For a pull request, describe the behavior change, add a regression test, and update the relevant guide. Use synthetic pages and data. Exclude personal profiles, MCP settings and screenshots of private tabs.

## Building a macOS release

Run `zsh scripts/package.zsh --check` to build and inspect a temporary package without signing or submitting it. CI tests Node 20 and 24 on Windows, Ubuntu and macOS. Only the macOS jobs check the Apple package.

For a public release, use a Mac with a valid **Developer ID Installer** identity and a Keychain profile provisioned with `xcrun notarytool store-credentials`. Keep credentials outside the repository. Set `INSTALLER_IDENTITY` to the identity name and `NOTARY_PROFILE` to the profile name, then run `zsh scripts/package.zsh` from a clean checkout. This submits the signed package to Apple. Only after signature, notarization, stapling and Gatekeeper checks succeed will the package appear under `dist/`.

The package places files in `/Applications/ChromeControl`. Each user must still run `Install.command` there to register the server under their own account. Test on a clean Mac before publishing. The signature covers the package, not a separate ZIP.
