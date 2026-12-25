const browser = require("./browser.cjs");
const { connect, sync, tabs } = browser;
const { actions } = require("./schema.cjs");
const { cursor } = require("./overlay.cjs");
const { batch, changes, snapshots, readTree } = require("./batch.cjs");
const { msg, checkInput } = require("./safety.cjs");
let active;
function required(v) {
  if (v == null) throw Error("Missing action parameter");
  return v;
}
async function run(a, guard) {
  const k = a.action;
  if (!actions.includes(k)) throw Error("Unknown action");
  await connect(a.mode);
  sync();
  const profile = browser.remote ? "Existing Chrome" : "Separate Chrome profile";
  if (k === "tabs") {
    const rows = await Promise.all(
      [...tabs].map(async ([id, p]) => {
        const title = await p.title().catch(() => "");
        const url = p.url().split(/[?#]/)[0];
        if (
          a.query &&
          !(title + " " + url).toLowerCase().includes(a.query.toLowerCase())
        )
          return;
        return (
          id + " " + (id === active ? "[selected] " : "") + title + " " + url
        );
      }),
    );
    return [
      msg(
        profile +
          " · Chrome Control 3.3\n" +
          (rows.filter(Boolean).join("\n") || "No matching tabs"),
      ),
    ];
  }
  let p = tabs.get(a.tab ?? active);
  if (k === "open") {
    const url = new URL(a.url);
    if (
      !["http:", "https:"].includes(url.protocol) ||
      url.username ||
      url.password
    )
      throw Error("Provide an HTTP(S) URL without credentials");
    p = await browser.context.newPage();
    sync();
    active = [...tabs].find(([, v]) => v === p)[0];
    await p.goto(url.href, { waitUntil: "domcontentloaded", timeout: 20000 });
  } else if (!p) throw Error("Choose a tab from tabs or open a URL");
  else active = a.tab ?? active;
  p.setDefaultTimeout(5000);
  const label = () => profile + " · tab " + active + " · " + p.url();
  if (a.expectedUrl !== undefined && p.url() !== a.expectedUrl)
    throw Error("Unexpected URL. Inspect the tab first.");
  if (k === "focus" || a.focus !== false) await p.bringToFront();
  if (k !== "focus" && !/^https?:/.test(p.url()))
    throw Error("Only HTTP(S) pages can be controlled");
  if (k === "batch") return batch(p, a, run);
  if (a.ref && !/^(?:f[0-9]+)?e[0-9]+$/.test(a.ref))
    throw Error("Use the ref from a fresh snapshot on this tab");
  const l = a.firstLink
    ? p
        .locator("css=" + a.firstLink)
        .filter({ visible: true })
        .first()
    : a.ref
      ? p.locator("aria-ref=" + a.ref)
      : a.css
        ? p.locator(a.css)
        : a.role
          ? p.getByRole(a.role, { name: a.name, exact: true })
          : a.text
            ? p.getByText(a.text, { exact: true })
            : null;
  const m = p.mouse,
    xy = () => [required(a.x), required(a.y)];
  if (guard) {
    await required(l).waitFor({
      state: "visible",
      timeout: k === "verify" || a.firstLink ? 12000 : 5000,
    });
    await guard();
  }
  if (
    a.cursor !== false &&
    [
      "click",
      "double_click",
      "hover",
      "drag",
      "fill",
      "select",
      "type",
      "press",
      "scroll",
    ].includes(k)
  ) {
    let x = a.x,
      y = a.y;
    if (l) {
      await l.scrollIntoViewIfNeeded();
      const b = await l.boundingBox();
      if (b) {
        x = b.x + b.width / 2;
        y = b.y + b.height / 2;
      }
    }
    if (Number.isFinite(x) && Number.isFinite(y))
      await cursor(
        p,
        x,
        y,
        ["click", "double_click", "drag", "fill", "select"].includes(k),
      );
  }
  if (guard) await guard(l);
  await checkInput(p, k, l, a);
  switch (k) {
    case "verify":
      await required(l).waitFor({ state: "visible", timeout: 4000 });
      break;
    case "screenshot":
      return [
        msg(label()),
        {
          type: "image",
          mimeType: "image/png",
          data: (await p.screenshot({ scale: "css" })).toString("base64"),
        },
      ];
    case "click":
    case "double_click":
    case "hover": {
      const f = k === "double_click" ? "dblclick" : k;
      if (a.linkHref) {
        const node = await l.elementHandle({ timeout: 3000 });
        try {
          if ((await node.evaluate((el) => el.href)) !== a.linkHref)
            throw Error("First link changed before click");
          await guard();
          await node.click({ timeout: 5000 });
        } finally {
          await node.dispose().catch(() => {});
        }
      } else if (l) await l[f]();
      else await m[f === "hover" ? "move" : f](...xy());
      break;
    }
    case "drag": {
      const dest = [required(a.toX), required(a.toY)];
      await m.move(...xy());
      await m.down();
      try {
        await Promise.all([
          a.cursor !== false && cursor(p, ...dest),
          m.move(...dest, { steps: 24 }),
        ]);
      } finally {
        await m.up();
      }
      break;
    }
    case "fill":
      await required(l).fill(required(a.value));
      break;
    case "select":
      await required(l).selectOption(required(a.value));
      break;
    case "type":
      if (l) await l.focus();
      await checkInput(p, k, null, a);
      await p.keyboard.insertText(required(a.value));
      break;
    case "press":
      if (l) await l.press(required(a.key));
      else await p.keyboard.press(required(a.key));
      break;
    case "scroll":
      if (a.x != null) await m.move(...xy());
      await m.wheel(a.deltaX ?? 0, a.deltaY ?? 600);
      break;
    case "wait":
      if (l) await l.waitFor({ state: "visible" });
      else await p.waitForTimeout(Math.max(0, Math.min(a.ms ?? 500, 5000)));
      break;
    case "back":
      await p.goBack();
      break;
    case "forward":
      await p.goForward();
      break;
    case "reload":
      await p.reload();
      break;
    case "close":
      await p.close();
      return [msg("Closed tab " + active)];
  }
  if (guard) return;
  if (!/^https?:/.test(p.url())) return [msg(label())];
  let tree;
  try {
    tree = await readTree(p);
  } catch {
    return [msg(label() + " · snapshot unavailable, retry snapshot")];
  }
  const previous = snapshots.get(p);
  snapshots.set(p, tree);
  if (k === "changes") return [msg(label() + "\n" + changes(previous, tree))];
  const start = Math.max(0, a.offset || 0),
    end = start + 12000;
  const content = [
    msg(
      label() +
        "\n" +
        tree.slice(start, end) +
        (tree.length > end ? "\nContinue with offset " + end : ""),
    ),
  ];
  if (k === "inspect")
    content.push({
      type: "image",
      mimeType: "image/png",
      data: (await p.screenshot({ scale: "css" })).toString("base64"),
    });
  return content;
}
module.exports = { run };
