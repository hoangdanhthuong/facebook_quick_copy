export const POST_BODY =
  '[data-ad-preview="message"],[data-ad-comet-preview="message"],[data-testid="post_message"]';
export const COMMENT_BODY =
  '[data-testid="comment-body"],[data-testid="comment_message"],[data-ad-rendering-role="comment_body"]';
export const REEL_BODY =
  '[data-testid="reel-caption"],[data-testid="reels-caption"],[data-testid="reel-description"]';
export const REEL_SCOPE =
  '[data-pagelet*="Reels"],[data-testid="reel"],[aria-label*="Reel" i]';
export const THREAD =
  '[role="article"],article,[data-testid="UFI2Comment/root"]';
export const COMMENT_SCOPE =
  '[data-testid="UFI2Comment/root"],:is(article,[role="article"])[aria-label*="comment" i],:is(article,[role="article"])[aria-label*="bình luận" i],:is(article,[role="article"])[aria-label*="coment" i]';
export const PRIVATE_AREA =
  '[data-pagelet*="Messenger" i],[data-testid*="messenger" i],[aria-label*="Messenger" i],[role="log"],[data-pagelet*="ChatTab" i]';
export const ACTION =
  'button,[role="button"],[role="menuitem"],[role="tab"],[role="switch"],summary';
export const LINK = 'a[href],[role="link"]';
export const INTERACTIVE =
  ACTION +
  "," +
  LINK +
  ',input,textarea,select,label,video,audio,img,svg,canvas,[contenteditable]:not([contenteditable="false"]),[role="textbox"],[role="menu"],[role="slider"],[tabindex]:not([tabindex="-1"])';
export const UI =
  ACTION +
  ',[role="toolbar"],[role="menu"],[role="navigation"],[role="status"],time,script,style,noscript,template,[data-testid="comment-author"],[data-testid="post-author"],[data-testid="comment-timestamp"],[data-testid="edited-indicator"],[data-testid="UFI2Comment/bodyContext"]';
export const HIDDEN = '[hidden],[inert],[aria-hidden="true"]';

const expansionLabels = new Set([
  "see more",
  "show more",
  "read more",
  "view more",
  "xem thêm",
  "voir plus",
  "mehr anzeigen",
  "ver más",
  "mostra altro",
  "ver mais",
]);

const collapseLabels = new Set([
  "see less",
  "show less",
  "read less",
  "ẩn bớt",
  "thu gọn",
  "voir moins",
  "weniger anzeigen",
  "ver menos",
  "mostra meno",
]);

function controlHasLabel(control, labels) {
  return [control.getAttribute("aria-label"), control.textContent].some(
    (label) =>
      labels.has(
        label
          ?.trim()
          .toLowerCase()
          .replace(/[.…]+$/u, "")
          .trim(),
      ),
  );
}

export function hasCollapseControl(element) {
  return [...element.querySelectorAll(ACTION)].some(
    (control) =>
      visible(control) &&
      control.getClientRects().length &&
      controlHasLabel(control, collapseLabels),
  );
}

export function expansionControls(element) {
  const controls = [...element.querySelectorAll(ACTION + ",a[href]")].slice(
    0,
    40,
  );
  return controls.filter((control) => {
    if (
      control.closest(HIDDEN) ||
      control.matches(':disabled,[aria-disabled="true"]') ||
      control.getAttribute("aria-expanded") === "true" ||
      (control instanceof HTMLButtonElement &&
        control.form &&
        control.type !== "button") ||
      !visible(control) ||
      !control.getClientRects().length ||
      control.closest(THREAD) !== element.closest(THREAD)
    )
      return false;
    const href = control.getAttribute("href");
    if (href && href !== "#" && href !== location.href + "#") return false;
    return controlHasLabel(control, expansionLabels);
  });
}

export function onSupportedRoute() {
  return (
    /^(www\.|m\.)?facebook\.com$/i.test(location.hostname) &&
    !/^\/(?:messages|messenger|login|checkpoint|recover|settings)(?:\/|$)/i.test(
      location.pathname,
    )
  );
}

export function allowedTarget(target) {
  return (
    target instanceof Element &&
    target.isConnected &&
    !target.closest(INTERACTIVE + "," + PRIVATE_AREA + "," + HIDDEN)
  );
}

export function visible(element, style = getComputedStyle(element)) {
  return (
    !element.matches(HIDDEN) &&
    style.display !== "none" &&
    style.visibility !== "hidden" &&
    style.visibility !== "collapse" &&
    style.opacity !== "0" &&
    style.contentVisibility !== "hidden" &&
    !(
      style.position === "absolute" &&
      (style.clip !== "auto" || style.clipPath !== "none") &&
      parseFloat(style.width) <= 2 &&
      parseFloat(style.height) <= 2
    )
  );
}
