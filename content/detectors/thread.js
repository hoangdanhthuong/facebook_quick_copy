import {
  COMMENT_BODY,
  COMMENT_SCOPE,
  POST_BODY,
  THREAD,
} from "../selectors.js";

export function threadContext(target) {
  const scope = target.closest(THREAD);
  const parent = scope?.parentElement?.closest(THREAD);
  const body = target.closest(COMMENT_BODY);
  const label = scope?.getAttribute("aria-label") ?? "";
  const isPostBody = Boolean(target.closest(POST_BODY));
  const comment = Boolean(
    body ||
    (!isPostBody &&
      scope &&
      (scope.matches(COMMENT_SCOPE) ||
        parent ||
        /^(reply|phản hồi|trả lời)\b/i.test(label))),
  );
  const reply =
    comment &&
    (Boolean(
      scope?.closest(
        '[data-testid="comment-reply"],[data-testid="UFI2Comment/reply"]',
      ),
    ) ||
      /^(reply|phản hồi|trả lời)/i.test(label) ||
      Boolean(
        parent &&
        (parent.matches(COMMENT_SCOPE) ||
          parent.parentElement?.closest(THREAD)),
      ));
  return { scope, comment, reply, body };
}

export function directedCommentBody(target, scope) {
  // Some threads mark the body with direction only. Reject unscoped prose
  // and keep the author's sibling link and the action row outside the range.
  if (!scope || scope === target) return null;
  let body = null;
  let paragraphGroup = null;
  for (let node = target; node && node !== scope; node = node.parentElement) {
    if (node.matches('div[dir="auto"],div[dir="ltr"],div[dir="rtl"]'))
      body = node;
    if (
      node.matches('span[dir="auto"],span[dir="ltr"],span[dir="rtl"]') &&
      node.querySelector(":scope > div")
    )
      paragraphGroup = node;
  }
  return paragraphGroup ?? body;
}
