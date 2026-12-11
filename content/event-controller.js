import { detectContent } from "./content-detector.js";
import { copyText } from "./engines/clipboard-engine.js";
import { expandContent } from "./engines/expansion-engine.js";
import { selectText } from "./engines/selection-engine.js";
import { cleanText, countText, extractText } from "./engines/text-cleaner.js";
import { allowedTarget, onSupportedRoute } from "./selectors.js";
import { clearHighlight, highlight } from "./ui/highlight.js";
import { createHoverCopy } from "./ui/hover-copy.js";
import { clearToast, notify, prepareSound } from "./ui/toast.js";

const titles = {
  REEL: "Reels caption copied!",
  POST: "Caption copied!",
  COMMENT: "Comment copied!",
  REPLY: "Reply copied!",
};

export function createController() {
  let settings;
  let listeners;
  let pending;
  let gesture;
  let previousHoverTarget;
  let pointerPosition;
  const hover = createHoverCopy(copy);

  async function copy(target, endTarget = target) {
    if (pending || !listeners || !onSupportedRoute() || !allowedTarget(target))
      return;
    const options = settings;
    let result = detectContent(target, options);
    if (!result) {
      notify("No supported content detected.", options, {
        error: true,
        detail: "Try selecting the text manually.",
      });
      return;
    }
    if (!result.enabled || !result.element.contains(endTarget)) return;
    const operation = new AbortController();
    pending = operation;
    const { signal } = operation;
    const initialUrl = location.href;
    const sound = prepareSound(options.playNotificationSound);
    let success = false;
    try {
      const partial = result.isExpandable && !options.autoExpandSeeMore;
      if (result.isExpandable && options.autoExpandSeeMore) {
        result = await expandContent(result, options, signal);
        if (signal.aborted || initialUrl !== location.href) return;
        if (!result) {
          notify("Could not fully expand the text.", options, {
            error: true,
            detail: "Expand it manually and try again.",
          });
          return;
        }
      }
      const entry = extractText(result.element);
      const text = cleanText(entry.text, options, result.metadata);
      if (!text.trim()) {
        notify("No text left to copy.", options, {
          error: true,
          detail:
            "Turn off Remove sentences with URLs to keep the original text.",
        });
        return;
      }
      const selection = getSelection();
      const savedRange = selection?.rangeCount
        ? selection.getRangeAt(0).cloneRange()
        : null;
      const copied = await copyText(text, signal);
      if (
        signal.aborted ||
        initialUrl !== location.href ||
        !result.element.isConnected
      )
        return;
      if (!copied || options.highlightCopiedText) {
        const selected = selectText(entry);
        if (!selected && options.highlightCopiedText) highlight(result.element);
        if (!copied) {
          notify("Unable to copy automatically.", options, {
            error: true,
            detail: selected
              ? "Press Ctrl+C or Cmd+C to copy the selected text."
              : "Select the text manually, then press Ctrl+C or Cmd+C.",
          });
          return;
        }
      } else if (
        savedRange?.startContainer.isConnected &&
        savedRange.endContainer.isConnected
      ) {
        selection.removeAllRanges();
        selection.addRange(savedRange);
      }
      success = true;
      const { characterCount, wordCount } =
        options.showNotification &&
        (options.showCharacterCount || options.showWordCount)
          ? countText(text)
          : {};
      const counts = [
        options.showCharacterCount &&
          characterCount !== undefined &&
          characterCount.toLocaleString() + " characters",
        options.showWordCount &&
          wordCount !== undefined &&
          wordCount.toLocaleString() + " words",
      ]
        .filter(Boolean)
        .join(" · ");
      notify(partial ? "Visible text copied." : titles[result.type], options, {
        detail: counts,
      });
    } finally {
      sound(success);
      if (pending === operation) pending = null;
    }
  }

  function onPointerDown(event) {
    gesture =
      event.isTrusted && event.button === 0
        ? {
            x: event.clientX,
            y: event.clientY,
            moved: false,
            target: event.target,
          }
        : null;
  }

  function onPointerMove(event) {
    if (
      gesture &&
      event.buttons &&
      Math.hypot(event.clientX - gesture.x, event.clientY - gesture.y) > 5
    ) {
      gesture.moved = true;
    }
  }

  function onActivate(event) {
    if (
      !event.isTrusted ||
      event.button !== 0 ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      !gesture ||
      gesture.moved ||
      !allowedTarget(gesture.target) ||
      !allowedTarget(event.target)
    )
      return;
    const mode = settings.triggerMode;
    if (mode === "double-click" && event.type === "dblclick" && !event.altKey) {
      void copy(event.target);
    }
    if (
      event.type === "click" &&
      event.detail === 1 &&
      ((mode === "single-click" && !event.altKey) ||
        (mode === "alt-click" && event.altKey))
    ) {
      void copy(event.target);
    }
  }

  function onHover(event) {
    if (
      !event.isTrusted ||
      event.target === hover.host ||
      event.pointerType === "touch"
    )
      return;
    pointerPosition = { x: event.clientX, y: event.clientY };
    showHover(event.target, event.type === "pointermove");
  }

  function showHover(target, sameTargetCanBeSkipped) {
    if (!onSupportedRoute() || !allowedTarget(target)) {
      previousHoverTarget = null;
      return hover.leave();
    }
    if (sameTargetCanBeSkipped && target === previousHoverTarget) return;
    previousHoverTarget = target;
    const result = detectContent(target, settings);
    if (result?.enabled) hover.show(result.element, target, pointerPosition.y);
    else hover.leave();
  }

  return {
    configure(newSettings) {
      settings = newSettings;
      listeners?.abort();
      listeners = null;
      pending?.abort();
      pending = null;
      gesture = null;
      previousHoverTarget = null;
      pointerPosition = null;
      clearToast();
      clearHighlight();
      hover.hide();
      if (!settings.enabled || !settings.enableOnFacebook) return;

      listeners = new AbortController();
      const options = {
        signal: listeners.signal,
        passive: true,
        capture: true,
      };
      if (settings.triggerMode === "hover") {
        document.addEventListener("pointerover", onHover, options);
        document.addEventListener("pointermove", onHover, options);
        document.addEventListener(
          "pointerout",
          (event) => {
            if (!event.relatedTarget) {
              pointerPosition = null;
              previousHoverTarget = null;
              hover.leave();
            }
          },
          options,
        );
        document.addEventListener(
          "scroll",
          () => {
            if (!hover.host.isConnected || !pointerPosition) return;
            hover.hide();
            const target = document.elementFromPoint(
              pointerPosition.x,
              pointerPosition.y,
            );
            showHover(target, false);
          },
          options,
        );
        window.addEventListener("resize", hover.hide, options);
        window.addEventListener(
          "blur",
          (event) => {
            if (event.target === window) {
              pointerPosition = null;
              previousHoverTarget = null;
              hover.hide();
            }
          },
          { signal: listeners.signal },
        );
      } else {
        document.addEventListener("pointerdown", onPointerDown, options);
        document.addEventListener("pointermove", onPointerMove, options);
        document.addEventListener("click", onActivate, options);
        document.addEventListener("dblclick", onActivate, options);
      }
    },
    copySelection() {
      const selection = getSelection();
      if (!selection || selection.isCollapsed) return;
      const start = selection.anchorNode;
      const end = selection.focusNode;
      void copy(
        start instanceof Element ? start : start?.parentElement,
        end instanceof Element ? end : end?.parentElement,
      );
    },
  };
}
