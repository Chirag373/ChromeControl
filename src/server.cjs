const { shutdown } = require("./browser.cjs");
const { run } = require("./actions.cjs");
const { tool } = require("./schema.cjs");
const { msg, redact } = require("./safety.cjs");
async function handle(q) {
  if (q.id === undefined) return;
  let result, error;
  try {
    switch (q.method) {
      case "initialize":
        result = {
          protocolVersion: [
            "2024-11-05",
            "2025-03-26",
            "2025-06-18",
            "2025-11-25",
          ].includes(q.params.protocolVersion)
            ? q.params.protocolVersion
            : "2025-06-18",
          capabilities: { tools: {} },
          serverInfo: { name: "chrome-control", version: "3.3.0" },
        };
        break;
      case "ping":
        result = {};
        break;
      case "tools/list":
        result = { tools: [tool] };
        break;
      case "tools/call":
        if (q.params.name !== tool.name) throw Error("Unknown tool");
        result = { content: await run(q.params.arguments) };
        break;
      default:
        error = { code: -32601, message: "Unknown method" };
    }
  } catch (e) {
    result = { isError: true, content: [msg(redact(String(e.message)).slice(0, 600))] };
  }
  console.log(JSON.stringify({ jsonrpc: "2.0", id: q.id, result, error }));
}
(async () => {
  for await (const line of require("node:readline").createInterface({
    input: process.stdin,
  })) {
    try {
      await handle(JSON.parse(line));
    } catch {
      console.log(
        JSON.stringify({
          jsonrpc: "2.0",
          id: null,
          error: { code: -32700, message: "Parse error" },
        }),
      );
    }
  }
  await shutdown();
  process.exit();
})();
