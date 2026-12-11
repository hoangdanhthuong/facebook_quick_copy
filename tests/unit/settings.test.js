import test from "node:test";
import assert from "node:assert/strict";
import { DEFAULTS, validateSettings } from "../../shared/settings.js";
import { cleanText, countText } from "../../content/engines/text-cleaner.js";

test("defaults and supplied legacy settings resolve to the same options", () => {
  assert.deepEqual(validateSettings(), DEFAULTS);
  assert.deepEqual(
    validateSettings({
      enabled: true,
      trigger: "double",
      copyReels: true,
      copyPosts: true,
      copyComments: true,
      autoExpand: true,
      includeAuthor: false,
      preserveLineBreaks: true,
      showNotification: true,
      playSound: false,
    }),
    DEFAULTS,
  );
});

test("invalid storage values fall back independently", () => {
  assert.deepEqual(validateSettings(null), DEFAULTS);
  assert.deepEqual(
    validateSettings({
      enabled: "false",
      triggerMode: [],
      notificationDuration: 9001,
      expansionTimeout: Infinity,
      theme: "blue",
      copyComments: false,
    }),
    { ...DEFAULTS, copyComments: false },
  );
});

test("cleaning preserves UI-like story words and attribution is optional", () => {
  const text = ' Tôi nói: "See more, Like, Reply, Share." 😄\n\n\nPart 2.   ';
  const metadata = {
    author: "Linh",
    source: "https://www.facebook.com/example/posts/123",
  };
  assert.equal(cleanText(text, DEFAULTS, metadata), text.trim());
  assert.equal(
    cleanText(
      text,
      {
        ...DEFAULTS,
        removeExcessiveBlankLines: true,
        includeAuthorName: true,
        includeSourceUrl: true,
      },
      metadata,
    ),
    'Linh\nTôi nói: "See more, Like, Reply, Share." 😄\n\nPart 2.\n' +
      metadata.source,
  );
  assert.equal(
    cleanText("a\n\nb", { ...DEFAULTS, preserveLineBreaks: false }),
    "a b",
  );
  assert.equal(cleanText(text, { ...DEFAULTS, trimWhitespace: false }), text);
});

test("counts grapheme clusters and words across scripts", () => {
  assert.deepEqual(countText("👨‍👩‍👧‍👦 e\u0301 🇻🇳"), {
    characterCount: 5,
    wordCount: 1,
  });
});

test("removes complete URL sentences and preserves neighboring sentences and paragraphs", () => {
  const original =
    "Giữ câu đầu. Xem https://example.vn/phan.2?q=3. Giữ câu cuối!\n\n" +
    "www.example.com/part-3\nGiữ đoạn sau. Liên hệ my.name@example.com.";
  assert.equal(
    cleanText(original, DEFAULTS),
    "Giữ câu đầu. Giữ câu cuối!\n\nGiữ đoạn sau. Liên hệ my.name@example.com.",
  );
  assert.equal(
    cleanText(original, { ...DEFAULTS, removeUrlSentences: false }),
    original,
  );
  assert.equal(cleanText("Đọc tiếp ở example.org/story.", DEFAULTS), "");
});
