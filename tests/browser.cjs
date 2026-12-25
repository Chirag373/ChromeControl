const assert = require("node:assert"),
  http = require("node:http");
const s = http.createServer((req, res) => {
  res.setHeader("Content-Type", "text/html");
  if (req.url.startsWith("/private"))
    return res.end(`
      <input id="pw" type="password" autofocus style="position:fixed;left:0;top:0;width:120px;height:60px">
      <input id="otp" autocomplete="one-time-code">
      <input id="card" autocomplete="section-b billing cc-number">
      <input id="file" type="file">
      <a href="/next?token=hiddenLink">Continue</a>`);
  if (req.url === "/catalog")
    return res.end(
      '<a class="choice" hidden href="/wrong">Hidden</a><a class="choice" href="/movie?id=42">First movie</a><a class="choice" href="/wrong">Second</a>',
    );
  if (req.url === "/movie?id=42") return res.end("<h1>First movie</h1>");
  if (req.url === "/next")
    return res.end(
      '<button aria-label="Search filters">Filters</button><a href="/catalog">Browse</a>',
    );
  res.end(
    '<input aria-label="City"><button style="position:fixed;top:20px;left:50%" onclick="document.querySelector(\'p\').textContent=document.querySelector(\'input\').value">Apply</button><p></p><button onclick="location.hash=123">Change URL</button><a href="/next">Next</a><button onclick="history.pushState({},null,&quot;/results?q=test&quot;);document.querySelector(&quot;p&quot;).textContent=&quot;Filters&quot;">Search</button>',
  );
});
s.listen(0, "127.0.0.1", async () => {
  const c = require("node:child_process").spawn(
    process.execPath,
    [__dirname + "/../src/server.cjs", "--test"],
    { stdio: ["pipe", "pipe", "inherit"] },
  );
  const lines = require("node:readline")
    .createInterface({ input: c.stdout })
    [Symbol.asyncIterator]();
  let id = 0;
  async function send(method, params = {}) {
    c.stdin.write(
      JSON.stringify({ jsonrpc: "2.0", id: ++id, method, params }) + "\n",
    );
    let r = JSON.parse((await lines.next()).value);
    assert(!r.error);
    assert(!r.result.isError, r.result.content?.[0].text);
    return r.result;
  }
  try {
    await send("initialize", { protocolVersion: "2025-06-18" });
    let name = (await send("tools/list")).tools[0].name;
    async function act(action, args = {}) {
      let r = await send("tools/call", {
        name,
        arguments: { action, ...args },
      });
      console.log(action);
      return r.content;
    }
    await act("tabs");
    await act("open", { url: "http://127.0.0.1:" + s.address().port });
    await act("fill", { role: "textbox", name: "City", value: "Mumbai" });
    const snapshot = (await act("snapshot", { focus: false }))[0].text;
    const ref = snapshot.match(/button "Apply".*?ref=(e[0-9]+)/)?.[1];
    assert(ref, snapshot);
    assert.match(
      (await act("tabs", { query: "no-such-title" }))[0].text,
      /No matching/,
    );
    await act("hover", { ref, cursor: false });
    await act("click", { ref });
    assert.match(
      (await act("snapshot"))[0].text,
      /paragraph.*Mumbai|text: Mumbai/,
    );
    assert((await act("screenshot"))[1].data.startsWith("iVBOR"));
    const inspect = await act("inspect");
    assert.equal(inspect[1].type, "image");
    const steps = [
      { action: "fill", role: "textbox", name: "City", value: "Pune" },
      { action: "click", text: "Apply" },
      { action: "verify", text: "Pune" },
    ];
    const tab = Number(inspect[0].text.match(/tab (\d+)/)[1]);
    const batch = await act("batch", { tab, steps, paceMs: 400 });
    assert.match(batch[0].text, /3\/3 verified/);
    assert.match(batch[0].text, /Pune/);
    assert.match((await act("changes", { tab }))[0].text, /0 added, 0 removed/);
    async function reject(args, pattern) {
      c.stdin.write(
        JSON.stringify({
          id: ++id,
          method: "tools/call",
          params: {
            name,
            arguments: { action: "batch", tab, paceMs: 400, ...args },
          },
        }) + "\n",
      );
      const result = JSON.parse((await lines.next()).value).result;
      assert(result.isError);
      assert.match(result.content[0].text, pattern);
      console.log("Expected rejection", pattern);
    }
    await reject({ steps: [steps[0]] }, /ending with verify/);
    await reject(
      { steps, expectedUrl: "https://wrong.invalid/" },
      /Unexpected URL/,
    );
    await reject(
      { steps: [{ action: "verify", text: "missing" }, ...steps] },
      /0\/4 completed/,
    );
    await reject(
      { steps: [{ action: "click", text: "Change URL" }, ...steps] },
      /URL changed/,
    );
    await act("verify", { text: "Pune" });
    const go = { action: "click", text: "Search" },
      verify = { action: "verify", text: "Filters" };
    await reject(
      { steps: [go, verify], resultUrl: "https://wrong.invalid/" },
      /same-origin/,
    );
    await reject({ steps: [go, verify], resultUrl: "/wrong" }, /URL changed/);
    await act("back");
    const spa = await act("batch", {
      tab,
      steps: [steps[0], go, verify],
      paceMs: 400,
    });
    assert.match(spa[0].text, /3\/3 verified.*after navigation/);
    const full = await act("batch", {
      tab,
      steps: [
        { action: "click", text: "Next" },
        { action: "verify", role: "button", name: "Search filters" },
      ],
      resultUrl: "/next",
      paceMs: 400,
    });
    assert.match(full[0].text, /2\/2 verified.*after navigation/);
    const multi = [
      { action: "click", text: "Browse", nextPath: "/catalog" },
      { action: "click", firstLink: "a.choice", nextPath: "/movie" },
      { action: "verify", css: "h1" },
    ];
    await reject(
      { steps: [multi[0], { action: "verify", ref: "e1" }] },
      /Invalid batch/,
    );
    await reject(
      { steps: [{ ...multi[0], nextPath: "/unexpected" }, ...multi.slice(1)] },
      /URL changed/,
    );
    await act("back");
    const pages = await act("batch", { tab, steps: multi, paceMs: 400 });
    assert.match(pages[0].text, /3\/3 verified.*catalog.*movie.*First movie/);
    await act("close");
    const url = "http://127.0.0.1:" + s.address().port + "/private?key=hiddenValue#hiddenHash";
    const opened = await act("open", { url });
    assert.doesNotMatch(opened[0].text, /hiddenValue|hiddenHash|hiddenLink/);
    const privateTab = Number(opened[0].text.match(/tab (\d+)/)[1]);
    const deny = args => reject({ tab: privateTab, cursor: false, ...args }, /Manual input required/);
    await deny({ action: "type", value: "example" });
    await deny({ action: "press", key: "Enter" });
    await deny({ action: "click", x: 30, y: 25 });
    await deny({ action: "double_click", css: "#file" });
    for (const css of ["#pw", "#otp", "#card"]) {
      const fill = { action: "fill", css, value: "example" };
      await deny(fill);
      await deny({ steps: [fill, {action:"verify", text:"Continue"}] });
    }
    await act("close");
    console.log("PASS");
  } finally {
    c.stdin.end();
    s.close();
  }
});
