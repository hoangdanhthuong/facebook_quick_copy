import { detectContent } from "../content-detector.js";
import { extractText } from "./text-cleaner.js";

export function expandContent(result, settings, signal) {
  const { element, expansionControl: control } = result;
  const parent = element.parentElement;
  if (!parent || !control?.isConnected || signal.aborted)
    return Promise.resolve(null);

  const index = [...parent.children].indexOf(element);
  const locationBefore = location.href;
  const previous = extractText(element).text.trim();
  const prefix = previous.replace(/[\s.…]+$/u, "").slice(0, 90);
  return new Promise((resolve) => {
    function finish(value) {
      observer.disconnect();
      clearTimeout(timeout);
      signal.removeEventListener("abort", cancel);
      resolve(value);
    }

    function cancel() {
      finish(null);
    }

    function check() {
      if (!parent.isConnected || locationBefore !== location.href)
        return cancel();
      const candidate = element.isConnected ? element : parent.children[index];
      if (!candidate) return;
      const entry = extractText(candidate);
      const current = detectContent(entry.first?.parentElement, settings);
      if (
        current?.element !== candidate ||
        current.type !== result.type ||
        current.scope !== result.scope ||
        current.isExpandable
      )
        return;
      const full = entry.text.trim();
      if (
        prefix &&
        full.startsWith(prefix) &&
        full.length > previous.replace(/[.…]+$/u, "").length
      ) {
        finish(current);
      }
    }

    const observer = new MutationObserver(check);
    const timeout = setTimeout(cancel, settings.expansionTimeout);
    signal.addEventListener("abort", cancel, { once: true });
    observer.observe(parent, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: [
        "aria-expanded",
        "hidden",
        "aria-hidden",
        "style",
        "class",
      ],
    });
    if (control.matches("a[href]")) {
      // Expand the selected block without following the control's fragment link.
      control.addEventListener("click", (event) => event.preventDefault(), {
        once: true,
      });
    }
    control.click();
    check();
  });
}
