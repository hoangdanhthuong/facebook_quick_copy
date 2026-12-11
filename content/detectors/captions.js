import {
  POST_BODY,
  REEL_BODY,
  REEL_SCOPE,
  THREAD,
  expansionControls,
  hasCollapseControl,
} from "../selectors.js";

const reelPath = /^\/(?:reels?|videos\/reels)(?:\/|$)/;
const photoPath = /^\/photo(?:\.php)?\/?$/;

function directionalCaption(target) {
  const span = target.closest('span[dir="auto"]');
  if (!span || span.querySelector("video," + THREAD)) return null;
  if (!expansionControls(span).length && !hasCollapseControl(span)) return null;
  return span;
}

export function detectReel(target, context) {
  if (context.comment) return;
  const marked = target.closest(REEL_BODY);
  if (marked)
    return {
      element: marked,
      type: "REEL",
      confidence: 0.99,
      detectionMethod: "marked-reel-caption",
    };
  const reel = target.closest(REEL_SCOPE) || reelPath.test(location.pathname);
  if (reel) {
    const element = target.closest(POST_BODY);
    if (element)
      return {
        element,
        type: "REEL",
        confidence: 0.95,
        detectionMethod: "post-message-in-reel",
      };
    const directional = directionalCaption(target);
    const player = directional?.closest(
      '[data-visualcompletion="ignore-dynamic"]',
    );
    const group = directional?.closest(
      '[role="group"][data-visualcompletion="ignore"]',
    );
    const overlay =
      player?.querySelector("video") ||
      group?.parentElement?.parentElement?.querySelector(":scope > video");
    const sidebar =
      reelPath.test(location.pathname) &&
      directional?.closest('[role="complementary"]');
    if (directional?.querySelector(":scope > div") && (overlay || sidebar)) {
      return {
        element: directional,
        type: "REEL",
        confidence: 0.9,
        detectionMethod: "directional-reel-caption",
      };
    }
  }
}

export function detectPost(target, context) {
  if (context.comment) return;
  const element = target.closest(POST_BODY);
  if (element)
    return {
      element,
      type: "POST",
      confidence: 0.98,
      detectionMethod: "marked-post-message",
    };
  if (photoPath.test(location.pathname)) {
    const directional = directionalCaption(target);
    const panel = directional?.closest('[role="complementary"]');
    if (panel?.parentElement?.querySelector(':scope > [role="main"] img')) {
      return {
        element: directional,
        type: "POST",
        confidence: 0.9,
        detectionMethod: "directional-photo-caption",
      };
    }
  }
}

export function detectFallback(target, context) {
  const dialog = target.closest('[role="dialog"]');
  const scope = context.scope ?? dialog;
  if (!scope || context.comment) return;
  const directed = target.closest('div[dir="auto"]');
  const group = directed?.closest(
    '[data-ad-rendering-role="story_message"],[data-ad-rendering-role="description"]',
  );
  if (
    !group ||
    group === scope ||
    group.closest(THREAD) !== target.closest(THREAD)
  )
    return;
  const isReel = Boolean(
    target.closest(REEL_SCOPE) || /^\/reels?(?:\/|$)/.test(location.pathname),
  );
  return {
    element: group,
    type: isReel ? "REEL" : "POST",
    confidence: 0.82,
    detectionMethod: "scoped-story-text",
  };
}
