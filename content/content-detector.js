import {
  detectFallback,
  detectPost,
  detectReel,
} from "./detectors/captions.js";
import { directedCommentBody, threadContext } from "./detectors/thread.js";
import {
  allowedTarget,
  COMMENT_BODY,
  expansionControls,
  POST_BODY,
  REEL_BODY,
  THREAD,
  visible,
} from "./selectors.js";
import { extractText } from "./engines/text-cleaner.js";

const MIN_CONFIDENCE = 0.8;
const typeSettings = {
  REEL: "copyReelsCaptions",
  POST: "copyPostCaptions",
  COMMENT: "copyComments",
  REPLY: "copyReplies",
};

function detectThread(target, context, reply) {
  if (!context.comment || context.reply !== reply) return;
  const element = context.body ?? directedCommentBody(target, context.scope);
  if (!element) return;
  return {
    element,
    type: reply ? "REPLY" : "COMMENT",
    confidence: context.body ? 0.99 : 0.86,
    detectionMethod: context.body
      ? "marked-comment-body"
      : "scoped-comment-text",
  };
}

function detectReply(target, context) {
  return detectThread(target, context, true);
}

function detectComment(target, context) {
  return detectThread(target, context, false);
}

function findAuthor(element, scope) {
  const candidates = (scope ?? element.parentElement)?.querySelectorAll(
    '[data-testid="post-author"],[data-testid="comment-author"],h2 a,h3 a,h4 a,strong a,a[role="link"][tabindex="0"]',
  );
  for (const candidate of candidates ?? []) {
    if (
      !element.contains(candidate) &&
      candidate.closest(THREAD) === element.closest(THREAD) &&
      candidate.compareDocumentPosition(element) &
        Node.DOCUMENT_POSITION_FOLLOWING &&
      visible(candidate) &&
      candidate.getClientRects().length &&
      candidate.textContent.trim()
    ) {
      return candidate.textContent.trim();
    }
  }
  return "";
}

export function detectContent(target, settings) {
  if (!allowedTarget(target)) return null;
  const context = threadContext(target);
  const result = [
    detectReply,
    detectComment,
    detectReel,
    detectPost,
    detectFallback,
  ]
    .map((detect) => detect(target, context))
    .find(Boolean);
  if (!result || result.confidence < MIN_CONFIDENCE) return null;

  const { element, type } = result;
  if (
    element.matches(THREAD + ',[role="dialog"],main,body') ||
    !visible(element) ||
    !element.getClientRects().length ||
    element.querySelector(
      THREAD + "," + COMMENT_BODY + "," + POST_BODY + "," + REEL_BODY,
    ) ||
    !extractText(element).text.trim()
  )
    return null;

  const controls = expansionControls(element);
  return {
    ...result,
    enabled: settings[typeSettings[type]],
    scope: context.scope ?? element.closest('[role="dialog"]'),
    expansionControl: controls.length === 1 ? controls[0] : null,
    isExpandable: controls.length > 0,
    isExpanded: controls.length === 0,
    metadata: {
      author: settings.includeAuthorName
        ? findAuthor(element, context.scope)
        : "",
      source: settings.includeSourceUrl
        ? sourceUrl(element, context.scope)
        : "",
    },
  };
}

function sourceUrl(element, scope) {
  const links = scope?.querySelectorAll(
    'a[href*="/posts/"],a[href*="/permalink/"],a[href*="story_fbid="],a[href*="comment_id="],a[href*="/reel/"]',
  );
  for (const link of links ?? []) {
    if (
      element.contains(link) ||
      link.closest(THREAD) !== element.closest(THREAD)
    )
      continue;
    const url = new URL(link.href, location.href);
    if (
      url.protocol === "https:" &&
      /^(www\.|m\.)?facebook\.com$/.test(url.hostname)
    )
      return url.href;
  }
  const current = new URL(location.href);
  current.hash = "";
  for (const key of [...current.searchParams.keys()]) {
    if (
      ![
        "id",
        "story_fbid",
        "fbid",
        "v",
        "comment_id",
        "reply_comment_id",
      ].includes(key)
    ) {
      current.searchParams.delete(key);
    }
  }
  return current.href;
}
