import { INTERACTIVE } from "../selectors.js";

export function createHoverCopy(onCopy) {
  const host = document.createElement("div");
  const shadow = host.attachShadow({ mode: "open" });
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = "Copy";
  button.setAttribute("aria-label", "Copy this Facebook text");
  button.style.cssText =
    "color:white;background:#175ac4;border:1px solid #fff;border-radius:6px;padding:4px 9px;cursor:pointer;font:600 12px/18px system-ui";
  host.style.cssText = "position:fixed;z-index:2147483646";
  shadow.append(button);
  let current;
  let hideTimer;

  function hide() {
    clearTimeout(hideTimer);
    if (!current) return;
    current = null;
    host.remove();
  }

  function leave() {
    clearTimeout(hideTimer);
    hideTimer = setTimeout(hide, 160);
  }

  button.addEventListener("pointerenter", () => clearTimeout(hideTimer));
  button.addEventListener("pointerleave", leave);
  button.addEventListener("blur", leave);
  button.addEventListener("click", (event) => {
    if (!event.isTrusted) return;
    const target = current;
    hide();
    if (target?.isConnected) onCopy(target);
  });

  return {
    host,
    hide,
    leave,
    show(element, target, pointerY) {
      clearTimeout(hideTimer);
      const rect = element.getBoundingClientRect();
      const width = 63;
      const left =
        rect.right + 7 + width <= innerWidth
          ? rect.right + 7
          : rect.left - width;
      if (left < 0) return hide();
      if (host.isConnected && current && element.contains(current)) return;
      const top = Math.max(4, Math.min(innerHeight - 32, pointerY - 12));
      const occupied = document.elementFromPoint(left + 22, top + 12);
      if (occupied !== host && occupied?.closest(INTERACTIVE)) return hide();
      current = target;
      host.style.left = left + "px";
      host.style.top = top + "px";
      document.documentElement.append(host);
    },
  };
}
