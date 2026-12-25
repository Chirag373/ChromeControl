const positions = new WeakMap();
async function cursor(p, x, y, pulse = false) {
  const last = positions.get(p);
  positions.set(p, { x, y });
  await p
    .evaluate(
      ({ x, y, pulse, last }) => {
        let el = document.querySelector('div[data-ag-pointer="v1"]');
        if (!el) {
          el = document.createElement("div");
          el.dataset.agPointer = "v1";
          el.setAttribute("aria-hidden", "true");
          el.style.cssText =
            "all:initial;position:fixed!important;display:block!important;top:0;left:0;width:0;height:0;pointer-events:none!important;z-index:2147483647;transform:translate(50vw,50vh);transition:transform .35s cubic-bezier(.2,.75,.3,1),opacity .25s";
          if (last)
            el.style.transform = "translate(" + last.x + "px," + last.y + "px)";
          const root = el.attachShadow({ mode: "closed" });
          const svg = document.createElementNS(
            "http://www.w3.org/2000/svg",
            "svg",
          );
          svg.setAttribute("width", "34");
          svg.setAttribute("height", "38");
          svg.style.cssText =
            "position:absolute;left:-3px;top:-3px;filter:drop-shadow(0 2px 3px #16204799) drop-shadow(0 0 7px #9478ff)";
          const path = document.createElementNS(svg.namespaceURI, "path");
          path.setAttribute("d", "M3 3 L30 21 L18 22 L12 34 Z");
          path.setAttribute("fill", "#7051ff");
          path.setAttribute("stroke", "white");
          path.setAttribute("stroke-width", "2.5");
          path.setAttribute("stroke-linejoin", "round");
          svg.append(path);
          const label = document.createElement("span");
          label.textContent = "Antigravity";
          label.style.cssText =
            "position:absolute;top:27px;left:21px;background:#6243ec;color:white;font:600 12px system-ui;padding:4px 10px;border-radius:12px;box-shadow:0 2px 6px #18204838";
          el.placeLabel = (x, y) => {
            label.style.left = x > innerWidth - 140 ? "-115px" : "21px";
            label.style.top = y > innerHeight - 65 ? "-34px" : "27px";
          };
          root.append(svg, label);
          document.documentElement.append(el);
          el.getBoundingClientRect();
        }
        el.placeLabel?.(x, y);
        clearTimeout(el.hideTimer);
        clearTimeout(el.removeTimer);
        el.style.opacity = "1";
        el.style.transform = "translate(" + x + "px," + y + "px)";
        if (pulse) {
          const ring = document.createElement("div");
          ring.style.cssText =
            "position:absolute;pointer-events:none;left:-10px;top:-10px;width:16px;height:16px;border-radius:50%;border:2px solid #714aff;box-shadow:0 0 6px #b7a5ff,inset 0 0 5px #ffffff";
          document.documentElement.append(ring);
          ring.style.position = "fixed";
          ring.style.zIndex = "2147483646";
          ring.style.left = x - 10 + "px";
          ring.style.top = y - 10 + "px";
          ring.style.opacity = "0";
          ring.animate(
            [
              { transform: "scale(.6)", opacity: 1 },
              { transform: "scale(3)", opacity: 0 },
            ],
            { duration: 600, delay: 365 },
          );
          setTimeout(() => ring.remove(), 1050);
        }
        el.style.borderRadius = "50%";
        el.hideTimer = setTimeout(() => (el.style.opacity = "0"), 4500);
        el.removeTimer = setTimeout(() => el.remove(), 5000);
      },
      { x, y, pulse, last },
    )
    .catch(() => {});
  await p.waitForTimeout(365);
}
async function panel(p) {
  return p.evaluateHandle(() => {
    const host = document.createElement("div");
    host.style.cssText =
      "all:initial!important;position:fixed!important;top:14px!important;left:50%!important;transform:translateX(-50%)!important;z-index:2147483647!important;";
    const root = host.attachShadow({ mode: "closed" });
    const bar = document.createElement("div");
    bar.style.cssText =
      "display:flex;align-items:center;gap:10px;white-space:nowrap;background:#19182c;color:white;font:600 14px system-ui;border:1px solid #8f82ff;border-radius:24px;padding:6px 7px 6px 17px;box-shadow:0 5px 24px #1113";
    const label = document.createElement("span");
    label.textContent = "Antigravity";
    bar.append(label);
    let paused = false,
      stopped = false;
    function button(text, color, fn) {
      const b = document.createElement("button");
      b.style.cssText =
        "cursor:pointer;border:0;border-radius:20px;padding:7px 14px;font:600 13px system-ui;color:#16152d;background:" +
        color;
      b.textContent = text;
      b.onclick = (e) => {
        if (e.isTrusted) fn(b);
      };
      bar.append(b);
    }
    button("Pause", "#cec6ff", (b) => {
      paused = !paused;
      b.textContent = paused ? "Resume" : "Pause";
    });
    button("Stop", "#ffb3bd", () => {
      stopped = true;
      label.textContent = "Stopping…";
    });
    const escape = (e) => {
      if (e.isTrusted && e.key === "Escape") stopped = true;
    };
    window.addEventListener("keydown", escape, true);
    root.append(bar);
    document.documentElement.append(host);
    const close = () => {
      host.remove();
      window.removeEventListener("keydown", escape, true);
    };
    const timer = setTimeout(close, 90000);
    return {
      close: () => {
        clearTimeout(timer);
        close();
      },
      state: ({ line, box }) => {
        if (!host.isConnected || stopped) return "stopped";
        if (line) label.textContent = line;
        // Keep the stop controls accessible without intercepting a target click.
        if (box) {
          const rect = host.getBoundingClientRect();
          const x = box.x + box.width / 2, y = box.y + box.height / 2;
          if (x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom) {
            const top = y < innerHeight / 2 ? "auto" : "14px";
            host.style.setProperty("top", top, "important");
            host.style.setProperty("bottom", top === "auto" ? "14px" : "auto", "important");
          }
        }
        return paused ? "paused" : "running";
      },
    };
  });
}
module.exports = { cursor, panel };
