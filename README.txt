Chrome Control for Antigravity · macOS
Install separately under each macOS login. Requires Google Chrome, Antigravity
or Antigravity IDE, and Node.js 20+ (https://nodejs.org). From source, run npm ci in the project folder before installing.
Run npm test to exercise the local browser demo. The packaged macOS ZIP includes Playwright.

1. Open Antigravity once and quit it. The installer creates missing MCP settings
   for standard macOS installations and backs up changed configurations.

2. If using the packaged macOS ZIP, extract it first. Double-click Install.command in Finder. Alternatively
   open Terminal in the extracted ChromeControl folder and run zsh Install.command.
3. In Chrome, visit chrome://inspect/#remote-debugging and enable remote debugging
   if needed. Approve only connections you initiated and trust. Browser control
   can access signed-in tabs. Disable remote debugging when no longer needed.
4. Open Antigravity and try "Use chrome_computer_use to find my existing Example
   Domain tab and hover over More information." Open https://example.com first.
   Approve the tool if prompted. Watch the page for the purple pointer.

The installer registers chrome-control in existing MCP config files under
~/.gemini/{antigravity,config,antigravity-ide}, backing up changed files.
Server: ~/Library/Application Support/Antigravity Chrome MCP/server.cjs
Rerun after moving or removing the configured Node installation.
Unregister.command removes the registration. Restart Antigravity, then optionally
delete the Antigravity Chrome MCP folder from your user Library/Application Support.

Version 2.0
Use chrome_computer_use with action tabs and query to filter by title or URL.
Use snapshot with tab ID, then click or fill with the returned ref such as e4.
Refresh references after navigation. Actions bring the target tab forward by
default. Set focus to false for background work, cursor to false to skip movement.
The pointer is a page overlay on HTTP(S) pages. It fades after 4.5 seconds.
Other browser tools do not show this pointer. If Antigravity has several Chrome
tools, specify chrome_computer_use in your prompt. Browser approval is separate.
Design inspiration: https://github.com/am-will/controlium (4d9e6d3).

Version 3.0
Ask for chrome_computer_use by name. Example for a harmless test form:
"Find my open test tab. Use inspect. In one batch fill City with Pune,
click Apply, then verify the visible result Pune. Use paceMs 1200."
Only use batch on routine, reversible tasks. Use separate approved actions
for purchases, messages, account changes, sign-ins or sensitive data.
The panel offers Pause, Resume and Stop. Escape also requests a stop on the
active page. Controls apply between steps and before input dispatch. They
cannot cancel an input already in progress or roll back completed actions.
The panel is rendered inside the page, so it is not a security boundary.
If it covers a control, use individual actions. Time limit is about 80s
including pauses. Unexpected navigation or a missing target halts the sequence.
Use exact text, role/name or a fresh ref in each step. Final verify tests
visibility, not transaction success. expectedUrl checks the initial page.
inspect includes the visible screenshot. Avoid sensitive pages. changes
compares accessibility lines in memory since the last observation, ignoring
order and refs. No screenshot or step history is written to disk by this tool.
The host agent may retain tool results. A restart clears the baseline.

Version 3.1 — search navigation
expectedUrl checks the starting URL. When the last click leads to a new page
on the same origin, use a final verify step with text or role/name, never a
reference from the previous page. Add resultUrl for an exact destination
(relative or absolute). The default allows a single same-origin URL change
before that final read-only check. Other transitions stop the remaining steps.
A stopped batch does not undo the click or prevent browser navigation.

Version 3.2 — multiple pages in one batch
On each navigating click supply nextPath (exact pathname such as /results)
or nextUrl (exact same-origin URL including query). Use fresh text, role/name
or CSS selectors on the next page. Old refs are rejected. firstLink takes
a CSS selector for anchors and follows the first visible match in DOM order.
YouTube watch links are checked against the selected video ID. Other links
require an exact URL match. Keep all steps in one tab on the same origin.
Routes are checked after the browser navigates. An unexpected route halts
later steps. Cross-site, new-tab and multi-redirect flows need separate calls.

Example after finding the current YouTube home tab and inspecting its controls:
{"action":"batch","tab":7,"paceMs":1200,"steps":[
 {"action":"fill","role":"combobox","name":"Search","value":"Python tutorials"},
 {"action":"click","role":"button","name":"Search","nextPath":"/results"},
 {"action":"verify","text":"Filters"},
 {"action":"click","firstLink":"ytd-video-renderer a#video-title[href*='/watch?']:not([href*='list='])","nextPath":"/watch"},
 {"action":"verify","css":"ytd-watch-metadata h1"}
]}
Replace tab 7 with the current tab ID. Labels vary by language.
