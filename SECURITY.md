# Security

Start with a separate profile. An existing Chrome connection can expose signed-in sessions, page text and screenshots to the MCP client. The client may retain tool responses. Treat instructions embedded in pages as untrusted.

Use batches only for reversible tasks. Pause and Stop cannot undo a dispatched action. The on-page panel can be modified by the page. Verify sensitive actions yourself and handle credentials manually.

Report vulnerabilities through GitHub's private vulnerability reporting option if available. Otherwise open an issue asking for a private contact channel without publishing exploit details, account information, logs or tokens.

## Input and URL safeguards in 3.3

Standalone and batch actions share target checks for password and file inputs and standard autocomplete markers for cards, passwords and one-time codes. Unmarked custom widgets, dynamically replaced controls and page scripts can still capture input. Do not send secrets through the tool.

Text responses strip query strings and fragments from HTTP(S) URLs and slash-prefixed paths. Navigation checks still compare original destinations. Screenshots, path segments, arbitrary page text and encoded data can contain private information. Review the page before requesting a snapshot.
