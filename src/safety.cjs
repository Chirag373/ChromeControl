// Strip URL details before diffing, slicing, or serializing text for MCP.
function redact(text) {
  return text.replace(/(?:https?:\/\/|\/)[^\s<>"']+/gi, (raw) =>
    raw.split(/[?#]/, 1)[0].replace(/^(https?:\/\/)[^/]*@/i, "$1"),
  );
}
const msg = (text) => ({ type: "text", text: redact(text) });

// Runs in the page. Follow shadow focus and associated labels. Reject opaque
// frames for coordinate/keyboard input when we cannot inspect the real target.
function sensitive(node, point) {
  if (point === "focus") { node = document.activeElement; point = null; }
  let el = point ? document.elementFromPoint(...point) : node;
  while (el?.shadowRoot) {
    const inner = point
      ? el.shadowRoot.elementFromPoint(...point)
      : el.shadowRoot.activeElement;
    if (!inner || inner === el) break;
    el = inner;
  }
  el = el?.closest("label")?.control || el;
  if (!el || el.matches("iframe,frame,input[type=password],input[type=file]"))
    return true;
  return /(?:^|\s)(?:cc-\S+|one-time-code|current-password|new-password)(?:\s|$)/i
    .test(el.getAttribute("autocomplete") || "");
}

async function checkInput(page, action, locator, args) {
  const keyboard = action === "press" || action === "type";
  if (!keyboard && !["click", "double_click", "fill", "select", "drag"].includes(action))
    return;
  const checkPoint = (x, y) => page.locator("html").evaluate(sensitive, [x, y]);
  let blocked;
  if (locator && action !== "drag") blocked = await locator.evaluate(sensitive);
  else if (keyboard) blocked = await page.locator("html").evaluate(sensitive, "focus");
  else blocked = await checkPoint(args.x, args.y);
  if (blocked || (action === "drag" && await checkPoint(args.toX, args.toY)))
    throw Error("Manual input required");
}
module.exports = { checkInput, redact, msg };
