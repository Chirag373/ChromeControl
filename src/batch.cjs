const { stepKinds, stepFields } = require("./schema.cjs");
const { panel } = require("./overlay.cjs");
const { msg, redact } = require("./safety.cjs");
const snapshots = new WeakMap();
function changes(before, after) {
  if (before === undefined)
    return "Baseline captured. Call changes again after an update.";
  function extra(a, b, sign) {
    const counts = new Map();
    for (const line of b) counts.set(line, (counts.get(line) || 0) + 1);
    const result = [];
    for (const line of a) {
      const n = counts.get(line) || 0;
      if (n) counts.set(line, n - 1);
      else result.push(sign + " " + line.trim().slice(0, 300));
    }
    return result;
  }
  const lines = (s) => s.replace(/ \[ref=[^\]]+\]/g, "").split("\n");
  const a = lines(before),
    b = lines(after);
  const removed = extra(a, b, "−"),
    added = extra(b, a, "+");
  return [
    added.length + " added, " + removed.length + " removed (up to 10 each)",
    ...removed.slice(0, 10),
    ...added.slice(0, 10),
  ].join("\n");
}
async function readTree(p) {
  return redact(await p.locator("body").ariaSnapshot({ mode: "ai", timeout: 3000 }));
}
function validateBatch(a) {
  if (
    !Number.isInteger(a.tab) ||
    !Array.isArray(a.steps) ||
    !a.steps.length ||
    a.steps.length > 10 ||
    a.steps.at(-1)?.action !== "verify"
  )
    throw Error("Supply a tab and 1–10 steps ending with verify");
  if (
    a.paceMs !== undefined &&
    (!Number.isInteger(a.paceMs) || a.paceMs < 400 || a.paceMs > 3000)
  )
    throw Error("Invalid paceMs");
  for (const [i, s] of a.steps.entries()) {
    if (
      !s ||
      !stepKinds.includes(s.action) ||
      ((s.nextPath || s.nextUrl || s.firstLink) && s.action !== "click") ||
      (s.nextPath && s.nextUrl) ||
      (s.nextPath && !/^\/(?!\/)[^?#]*$/.test(s.nextPath)) ||
      (s.ref &&
        a.steps
          .slice(0, i)
          .some((t) => t.nextPath || t.nextUrl || t.firstLink)) ||
      Object.entries(s).some(
        ([k, v]) => !Object.hasOwn(stepFields, k) || typeof v !== "string",
      ) ||
      [s.ref, s.role, s.text, s.css, s.firstLink].filter(Boolean).length !==
        1 ||
      (s.ref && !/^(f\d+)?e\d+$/.test(s.ref)) ||
      (["fill", "select"].includes(s.action) && s.value === undefined)
    )
      throw Error("Invalid batch step " + (i + 1));
  }
}
async function batch(p, a, run) {
  validateBatch(a);
  const url = p.url(),
    before = await readTree(p),
    done = [];
  const last = a.steps.at(-1);
  const canNavigate = a.steps.at(-2)?.action === "click" && !last.ref;
  const origin = new URL(url).origin;
  let destination;
  if (a.resultUrl !== undefined) {
    destination = new URL(a.resultUrl, url);
    if (
      !canNavigate ||
      destination.origin !== origin ||
      destination.username ||
      destination.password
    )
      throw Error(
        "resultUrl requires a same-origin destination and a final click followed by text or role verification",
      );
  }
  for (const step of a.steps) {
    if (step.nextUrl) {
      const target = new URL(step.nextUrl, url);
      if (target.origin !== origin || target.username || target.password)
        throw Error("Only same-origin step URLs are allowed");
    }
  }
  let bar = await panel(p),
    observed = url,
    pending = null,
    allowReplacement = false;
  const routeLog = [];
  const checkPage = () => {
    const current = p.url();
    if (current === observed) return;
    const u = new URL(current);
    if (
      !pending ||
      u.origin !== origin ||
      u.username ||
      u.password ||
      (pending.path && u.pathname !== pending.path) ||
      (pending.exact && pending.exact !== current) ||
      (pending.video && u.searchParams.get("v") !== pending.video)
    )
      throw Error("Page URL changed unexpectedly");
    routeLog.push(u.pathname + (pending.title ? " · " + pending.title : ""));
    observed = current;
    allowReplacement = true;
    pending = null;
  };
  const deadline = Date.now() + 80000;
  let line = "",
    pausedOnce = false;
  const guard = async (target) => {
    for (;;) {
      if (Date.now() > deadline) throw Error("Batch time limit");
      checkPage();
      const box = target ? await target.boundingBox() : null;
      const status = await bar
        .evaluate((b, args) => b.state(args), { line, box })
        .catch(() => "detached");
      if (status === "detached") {
        checkPage();
        if (!allowReplacement) throw Error("Document changed");
        allowReplacement = false;
        await bar.dispose().catch(() => {});
        bar = await panel(p);
        continue;
      }
      if (status === "stopped") throw Error("Stopped by user or panel removed");
      if (status === "running") return;
      pausedOnce = true;
      await p.waitForTimeout(120);
    }
  };
  try {
    for (const [i, step] of a.steps.entries()) {
      line =
        "Antigravity  ·  " +
        (i + 1) +
        "/" +
        a.steps.length +
        "  ·  " +
        step.action;
      await guard();
      await p.waitForTimeout(a.paceMs ?? 650);
      await guard();
      const finalClick = canNavigate && i === a.steps.length - 2;
      const target = { ...step, tab: a.tab, focus: false, cursor: a.cursor };
      const from = p.url();
      const route = {
        path: step.nextPath,
        exact: step.nextUrl ? new URL(step.nextUrl, from).href : undefined,
      };
      if (step.firstLink) {
        const link = p
          .locator("css=" + step.firstLink)
          .filter({ visible: true })
          .first();
        await link.waitFor({ state: "visible", timeout: 12000 });
        const info = await link.evaluate((el) => ({
          href: el.tagName === "A" ? el.href : "",
          title: el.innerText.trim() || el.title,
          other: el.target && el.target !== "_self",
        }));
        if (!info.href || info.other) throw Error("Expected a same-tab link");
        const u = new URL(info.href);
        if (
          u.origin !== origin ||
          u.username ||
          u.password ||
          (route.path && route.path !== u.pathname) ||
          (route.exact && route.exact !== u.href)
        )
          throw Error("Link destination mismatch");
        route.title = info.title.slice(0, 180);
        route.path = u.pathname;
        if (
          u.hostname === "www.youtube.com" &&
          u.pathname === "/watch" &&
          u.searchParams.get("v")
        )
          route.video = u.searchParams.get("v");
        else route.exact = u.href;
        target.linkHref = u.href;
      }
      await guard();
      allowReplacement = false;
      await run(target, guard);
      done.push(step.action);
      if (step.nextPath || step.nextUrl || step.firstLink || finalClick) {
        pending = route;
        if (finalClick && destination) route.exact = destination.href;
        if (
          (step.nextPath ||
            step.nextUrl ||
            step.firstLink ||
            (finalClick && destination && destination.href !== from)) &&
          p.url() === from
        ) {
          await p.waitForURL((u) => u.href !== from, {
            timeout: 15000,
            waitUntil: "commit",
          });
        }
      }
      await guard();
    }
    checkPage();
    if (destination && p.url() !== destination.href)
      throw Error("Expected result URL not reached");
  } catch (e) {
    throw Error(
      "Batch halted after " +
        done.length +
        "/" +
        a.steps.length +
        " completed. Earlier actions may persist. Inspect before retrying. " +
        redact(e.message).split("\n")[0].slice(0, 170),
    );
  } finally {
    await bar.evaluate((b) => b.close()).catch(() => {});
    await bar.dispose().catch(() => {});
  }
  checkPage();
  const after = await readTree(p);
  checkPage();
  snapshots.set(p, after);
  return [
    msg(
      "Tab " +
        a.tab +
        " · " +
        done.length +
        "/" +
        done.length +
        " verified · " +
        done.join(" → ") +
        (routeLog.length
          ? " · verified after navigation · " + routeLog.join(" → ")
          : "") +
        (pausedOnce ? " · resumed after pause" : "") +
        "\n" +
        changes(before, after),
    ),
  ];
}

module.exports = { batch, snapshots, changes, readTree };
