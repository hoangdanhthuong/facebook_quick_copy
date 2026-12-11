import { UI, visible } from "../selectors.js";

const blockDisplay = /^(block|flow-root|flex|grid|list-item|table)/;

export function extractText(element) {
  let text = "";
  let pendingBreak = false;
  let first = null;
  let last = null;
  const omitted = [];

  let trailingCollapsibleSpace = false;

  function lineBreak() {
    if (trailingCollapsibleSpace) text = text.slice(0, -1);
    trailingCollapsibleSpace = false;
    text += "\n";
  }

  function walk(node, preserveSpaces = false) {
    if (node.nodeType === Node.TEXT_NODE) {
      const raw = node.data.replace(/\r\n?/g, "\n");
      let value = preserveSpaces ? raw : raw.replace(/[\t\n\f\r ]+/g, " ");
      if (value === " " && !preserveSpaces && pendingBreak) return;
      if (pendingBreak && text && !text.endsWith("\n")) lineBreak();
      pendingBreak = false;
      if (
        !preserveSpaces &&
        (!text || text.endsWith("\n") || trailingCollapsibleSpace)
      ) {
        value = value.replace(/^ /, "");
      }
      if (!value) return;
      text += value;
      trailingCollapsibleSpace = !preserveSpaces && value.endsWith(" ");
      if (value.trim()) {
        first ??= node;
        last = node;
      }
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const style = getComputedStyle(node);
    if (node.matches(UI) || !visible(node, style)) {
      omitted.push(node);
      return;
    }
    if (node.tagName === "BR") {
      if (pendingBreak && text && !text.endsWith("\n")) lineBreak();
      lineBreak();
      pendingBreak = false;
      return;
    }
    const block = blockDisplay.test(style.display);
    if (block && text) pendingBreak = true;
    const preformatted = /^(pre|break-spaces)/.test(style.whiteSpace);
    for (const child of node.childNodes) walk(child, preformatted);
    if (block && text) pendingBreak = true;
  }

  walk(element);
  return { text, first, last, omitted };
}

const urlPattern =
  /(?<![\p{L}\p{N}_@])(?:https?:\/\/[^\s<>"“”]+|www\.[^\s<>"“”]+|(?:[a-z\d-]+\.)+(?:com|net|org|io|vn|edu|gov|co|me|info|biz|app|dev|ai)\b(?:\/[^\s<>"“”]*)?)/giu;

function removeSentencesWithUrls(text) {
  const segmenter = new Intl.Segmenter(undefined, { granularity: "sentence" });
  return text
    .split("\n")
    .flatMap((line) => {
      const urls = [];
      const masked = line.replace(urlPattern, (match, offset) => {
        const url = match.replace(/[.,!?;:…)\]}’']+$/u, "");
        if (!url) return match;
        urls.push(offset);
        return "x".repeat(url.length) + match.slice(url.length);
      });
      if (!urls.length) return [line];

      const kept = [];
      let nextUrl = 0;
      let afterRemoved = false;
      for (const { index, segment } of segmenter.segment(masked)) {
        const end = index + segment.length;
        if (urls[nextUrl] < end) {
          while (urls[nextUrl] < end) nextUrl++;
          afterRemoved = true;
          continue;
        }
        const original = line.slice(index, end);
        kept.push(
          afterRemoved && !kept.length ? original.trimStart() : original,
        );
        afterRemoved = false;
      }
      if (!kept.length) return [];
      const result = kept.join("");
      return [afterRemoved ? result.trimEnd() : result];
    })
    .join("\n");
}

export function cleanText(text, settings, metadata = {}) {
  let clean = settings.removeUrlSentences
    ? removeSentencesWithUrls(text)
    : text;
  if (settings.removeExcessiveBlankLines)
    clean = clean.replace(/\n(?:[ \t]*\n){2,}/g, "\n\n");
  if (!settings.preserveLineBreaks)
    clean = clean.replace(/[ \t]*\n[ \t\n]*/g, " ");
  if (settings.trimWhitespace) clean = clean.trim();
  return [
    settings.includeAuthorName && metadata.author,
    clean,
    settings.includeSourceUrl && metadata.source,
  ]
    .filter(Boolean)
    .join(settings.preserveLineBreaks ? "\n" : " ");
}

export function countText(text) {
  let characterCount = 0;
  for (const { segment } of new Intl.Segmenter().segment(text)) {
    if (segment.length) characterCount++;
  }
  let wordCount = 0;
  for (const segment of new Intl.Segmenter(undefined, {
    granularity: "word",
  }).segment(text)) {
    if (segment.isWordLike) wordCount++;
  }
  return { characterCount, wordCount };
}
