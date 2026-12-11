import { test, expect, chromium } from "@playwright/test";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { DEFAULTS } from "../../shared/settings.js";

const root =
  process.env.FBQC_EXTENSION_PATH ??
  fileURLToPath(new URL("../../", import.meta.url));
const fixture = await readFile(
  new URL("../fixtures/facebook.html", import.meta.url),
  "utf8",
);
const origin = "https://www.facebook.com";
let context, worker, popup, page, profile, errors;

test.beforeAll(async () => {
  profile = await mkdtemp(join(tmpdir(), "fb-quick-copy-"));
  context = await chromium.launchPersistentContext(profile, {
    channel: "chromium",
    args: ["--disable-extensions-except=" + root, "--load-extension=" + root],
    viewport: { width: 1100, height: 800 },
  });
  worker =
    context.serviceWorkers()[0] ??
    (await context.waitForEvent("serviceworker"));
  await context.grantPermissions(["clipboard-read", "clipboard-write"], {
    origin,
  });
  await context.route(origin + "/**", async (route) => {
    if (route.request().isNavigationRequest()) {
      await route.fulfill({
        contentType: "text/html; charset=utf-8",
        body: fixture,
      });
    } else {
      await route.abort();
    }
  });
  popup = await context.newPage();
  await popup.goto(new URL("/popup/popup.html", worker.url()).href);
});

test.beforeEach(async () => {
  await setOptions();
  errors = [];
  page = await context.newPage();
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(origin + "/fixture");
  await expect(page.locator("#post")).toBeVisible();
  await waitForIsolatedWorld();
  await recopy("clipboard sentinel");
});

test.afterEach(async () => {
  expect(errors).toEqual([]);
  await page?.close();
});

test.afterAll(async () => {
  await context?.close();
  if (profile) await rm(profile, { recursive: true, force: true });
});

async function setOptions(options = {}) {
  const settings = { ...DEFAULTS, ...options };
  await worker.evaluate(
    (value) => chrome.storage.local.set({ settings: value }),
    settings,
  );
  await expect(popup.locator("[name=triggerMode]")).toHaveValue(
    settings.triggerMode,
  );
}

async function clipboard() {
  return page.evaluate(() => navigator.clipboard.readText());
}

async function recopy(text) {
  await page.bringToFront();
  await page.evaluate((value) => navigator.clipboard.writeText(value), text);
}

async function checkClipboard(text) {
  await expect.poll(clipboard).toBe(text);
}

async function waitForIsolatedWorld() {
  const session = await context.newCDPSession(page);
  const worlds = [];
  session.on(
    "Runtime.executionContextCreated",
    ({ context: executionContext }) => {
      if (executionContext.auxData?.type === "isolated")
        worlds.push(executionContext.id);
    },
  );
  await session.send("Runtime.enable");
  let world;
  await expect
    .poll(async () => {
      for (const id of worlds) {
        const evaluation = await session.send("Runtime.evaluate", {
          contextId: id,
          returnByValue: true,
          expression:
            "globalThis.fbQuickCopyLoaded === true && Boolean(chrome.runtime.id)",
        });
        if (evaluation.result.value) return (world = id);
      }
      return undefined;
    })
    .toBeDefined();
  await session.send("Runtime.evaluate", {
    contextId: world,
    awaitPromise: true,
    expression:
      'import(chrome.runtime.getURL("content/content.js")).then(({initialize}) => initialize())',
  });
  return { session, world };
}

const caption =
  "First paragraph. I would like to share something. 👨‍👩‍👧‍👦 🇻🇳\n\nSecond paragraph, tiếng Việt. #still-a-link @Friend";

test("loads real MV3, selects a complete post and reports success", async () => {
  await expect(
    popup.getByRole("heading", { name: "FB Quick Copy" }),
  ).toBeVisible();
  await expect(popup.getByRole("status").first()).toHaveText("Enabled");
  await page.locator("#caption").dblclick();
  await checkClipboard(caption);
  await expect(page.getByRole("status")).toContainText("Caption copied!");
  await expect(page.getByRole("status")).toContainText("characters");
});

test("supports single-click, Option-click and hover", async () => {
  await setOptions({ triggerMode: "single-click" });
  await page.locator("#photo").click();
  await checkClipboard("Photo caption in a post modal.");
  await setOptions({ triggerMode: "alt-click" });
  await page.locator("#reply").click();
  await checkClipboard("Photo caption in a post modal.");
  await page.locator("#reply").click({ modifiers: ["Alt"] });
  await checkClipboard("Part 3 begins here.\nReply continuation.");
  await setOptions({ triggerMode: "hover" });
  await page.locator("#reel").hover();
  await expect(
    page.getByRole("button", { name: "Copy this Facebook text" }),
  ).toHaveCount(1);
  await page.getByRole("button", { name: "Copy this Facebook text" }).click();
  await checkClipboard("Reel modal caption.");
  await expect(
    page.getByRole("button", { name: "Copy this Facebook text" }),
  ).toHaveCount(0);
});

test("isolates comments, replies, adjacent comments and Reel comments", async () => {
  for (const [id, text, title] of [
    ["comment", "Part 2 with emoji 🥳.\nAnother paragraph.", "Comment copied!"],
    ["reply", "Part 3 begins here.\nReply continuation.", "Reply copied!"],
    ["neighbor", "A neighboring comment.", "Comment copied!"],
    ["reel-comment", "A comment on a Reel.", "Comment copied!"],
  ]) {
    await page.locator("#" + id).dblclick();
    await checkClipboard(text);
    await expect(page.getByRole("status")).toContainText(title);
  }
});

test("copies more than 30,000 characters and finds a scoped modal fallback", async () => {
  const text =
    "Full-length: " + (await page.locator("#long-data").textContent());
  expect(text.length).toBeGreaterThan(30000);
  await page.locator("#long > span").first().dblclick();
  await checkClipboard(text);
  await page.locator("#fallback").dblclick();
  await checkClipboard("Scoped fallback caption.");
});

test("expands only the targeted block across replacement and asynchronous updates", async () => {
  await page.locator("#short").dblclick();
  await checkClipboard("Expand the selected story and get the full text.");
  await expect(page.locator("#unrelated-button")).toBeVisible();
  await expect(page.getByRole("status")).toContainText("Caption copied!");
});

test("times out failed localized expansion and reports partial text when disabled", async () => {
  await setOptions({ expansionTimeout: 140 });
  await page.locator("#failed > span").dblclick();
  await expect(page.getByRole("alert")).toContainText("Could not fully expand");
  await checkClipboard("clipboard sentinel");
  await setOptions({ autoExpandSeeMore: false });
  await page.locator("#short").dblclick();
  await checkClipboard("Expand the selected story…");
  await expect(page.getByRole("status")).toContainText("Visible text copied.");
  await expect(page.locator("#expand-button")).toBeVisible();
});

test("ignores interactive elements and private surfaces", async () => {
  for (const locator of [
    "#story-link",
    '[data-testid="post-author"]',
    "#reaction",
    "#video",
    "#editor",
    "#private",
  ]) {
    await page.locator(locator).dblclick();
  }
  await expect(page.locator("#reaction")).toHaveAttribute(
    "data-clicked",
    "yes",
  );
  await checkClipboard("clipboard sentinel");
  await expect(page.getByRole("status")).toHaveCount(0);
  await page.locator("#unknown").dblclick();
  await expect(page.getByRole("alert")).toContainText(
    "No supported content detected.",
  );
});

test("preserves drag selection and disables without a refresh", async () => {
  await setOptions({ triggerMode: "single-click" });
  const rect = await page.locator("#caption").boundingBox();
  await page.mouse.move(rect.x + 4, rect.y + 5);
  await page.mouse.down();
  await page.mouse.move(rect.x + 95, rect.y + 5, { steps: 8 });
  await page.mouse.up();
  expect(
    await page.evaluate(() => getSelection().toString().length),
  ).toBeGreaterThan(0);
  await checkClipboard("clipboard sentinel");
  await setOptions({ enabled: false });
  await expect(popup.getByText("Disabled", { exact: true })).toBeVisible();
  await page.locator("#caption").dblclick();
  await checkClipboard("clipboard sentinel");
  await expect(page.getByRole("status")).toHaveCount(0);
});

test("reports real clipboard rejection and leaves a native selection", async () => {
  const { session, world } = await waitForIsolatedWorld();
  await session.send("Runtime.evaluate", {
    contextId: world,
    expression:
      'navigator.clipboard.writeText = async () => { throw new Error("Denied"); }; document.execCommand = () => false',
  });
  await page.locator("#reply").dblclick();
  await expect(page.getByRole("alert")).toContainText(
    "Unable to copy automatically.",
  );
  await expect
    .poll(() => page.evaluate(() => getSelection().toString()))
    .toContain("Reply continuation.");
  await checkClipboard("clipboard sentinel");
});

test("uses legacy clipboard fallback when modern write is denied", async () => {
  const { session, world } = await waitForIsolatedWorld();
  await session.send("Runtime.evaluate", {
    contextId: world,
    expression:
      'navigator.clipboard.writeText = async () => { throw new Error("Denied"); }',
  });
  await page.locator("#reply").dblclick();
  await checkClipboard("Part 3 begins here.\nReply continuation.");
  await expect(page.getByRole("status")).toContainText("Reply copied!");
});

test("persists popup settings, applies themes, clears timed toasts and resets", async () => {
  await popup.locator("[name=theme]").selectOption("dark");
  await expect(popup.locator("html")).toHaveAttribute("data-theme", "dark");
  await popup.reload();
  await expect(popup.locator("[name=theme]")).toHaveValue("dark");
  await setOptions({ theme: "dark", notificationDuration: 1000 });
  await page.locator("#reel").dblclick();
  await expect(page.locator(".card.dark")).toContainText(
    "Reels caption copied!",
  );
  await expect(page.getByRole("status")).toHaveCount(0, { timeout: 2500 });
  await setOptions({ theme: "light" });
  await page.locator("#photo").dblclick();
  await expect(page.locator(".card:not(.dark)")).toContainText(
    "Caption copied!",
  );
  await popup.getByRole("button", { name: "Reset to defaults" }).click();
  await expect(popup.locator("[name=theme]")).toHaveValue("system");
  expect(
    await worker.evaluate(
      async () => (await chrome.storage.local.get("settings")).settings,
    ),
  ).toEqual(DEFAULTS);
});

test("handles SPA replacement and prevents duplicate controllers and rapid expansion", async () => {
  const { session, world } = await waitForIsolatedWorld();
  await session.send("Runtime.evaluate", {
    contextId: world,
    awaitPromise: true,
    expression:
      'import(chrome.runtime.getURL("content/content.js")).then(({initialize}) => Promise.all([initialize(), initialize()]))',
  });
  await page.evaluate(() => {
    history.pushState({}, "", "/reel/fixture");
    document.querySelector("#reel").textContent = "New Reel after navigation.";
    const button = document.querySelector("#expand-button");
    button.addEventListener("click", () => {
      button.dataset.clicks = (Number(button.dataset.clicks) || 0) + 1;
      document.body.dataset.expansions = button.dataset.clicks;
    });
  });
  await page.locator("#reel").dblclick();
  await checkClipboard("New Reel after navigation.");
  await page.locator("#short").click({ clickCount: 4 });
  await checkClipboard("Expand the selected story and get the full text.");
  await expect(page.locator("body")).toHaveAttribute("data-expansions", "1");
  await page.evaluate(() => history.pushState({}, "", "/messages/t/example"));
  await page.locator("#reel").dblclick();
  await checkClipboard("Expand the selected story and get the full text.");
});

test("applies distinct, decoded PNG toolbar icons when toggled", async () => {
  await worker.evaluate(() => {
    const original = chrome.action.setIcon;
    chrome.action.setIcon = async (options) => {
      await original(options);
      const icon = options.imageData[16];
      globalThis.lastIcon = [
        icon.width,
        icon.height,
        icon.data[(8 * 16 + 2) * 4],
      ];
    };
  });
  await setOptions({ enabled: false });
  await expect
    .poll(() => worker.evaluate(() => globalThis.lastIcon))
    .toEqual([16, 16, 91]);
  await setOptions();
  await expect
    .poll(() => worker.evaluate(() => globalThis.lastIcon))
    .toEqual([16, 16, 22]);
});

test("includes optional attribution and only copies a selected supported block", async () => {
  await setOptions({
    includeAuthorName: true,
    includeSourceUrl: true,
    highlightCopiedText: false,
  });
  await page.locator("#caption").dblclick();
  await checkClipboard(
    "Example Author\n" +
      caption +
      "\nhttps://www.facebook.com/example/posts/123",
  );
  const title = await worker.evaluate(() => chrome.action.getTitle({}));
  expect(title).toContain("Enabled");
  await page.evaluate(() => {
    const node = document.querySelector("#reply").firstChild;
    const range = document.createRange();
    const start = node.data.indexOf("Part 3");
    range.setStart(node, start);
    range.setEnd(node, start + 6);
    getSelection().removeAllRanges();
    getSelection().addRange(range);
  });
  await worker.evaluate(async () => {
    const [tab] = await chrome.tabs.query({
      active: true,
      currentWindow: true,
    });
    await chrome.tabs.sendMessage(tab.id, { type: "copy-selection" });
  });
  await checkClipboard(
    "Part 3 begins here.\nReply continuation.\nhttps://www.facebook.com/fixture",
  );
  expect(await page.evaluate(() => getSelection().toString())).toBe("Part 3");
});

test("copies expanded text after transient user activation expires", async () => {
  await setOptions({ expansionTimeout: 7000 });
  const { session, world } = await waitForIsolatedWorld();
  await session.send("Runtime.evaluate", {
    contextId: world,
    expression: `{
      const write = navigator.clipboard.writeText.bind(navigator.clipboard);
      navigator.clipboard.writeText = (text) => {
        console.info("FBQC test activation", navigator.userActivation.isActive);
        return write(text);
      };
    }`,
  });
  await page.evaluate(() => {
    document.querySelector("#expand-button").onclick = () =>
      setTimeout(() => {
        document.querySelector("#expand").textContent =
          "Expand the selected story after activation expires.";
      }, 5300);
  });
  const activation = page.waitForEvent("console", {
    predicate: (message) => message.text().startsWith("FBQC test activation "),
    timeout: 8000,
  });
  await page.locator("#short").dblclick();
  expect((await activation).text()).toBe("FBQC test activation false");
  await checkClipboard("Expand the selected story after activation expires.");
});

test("rejects ambiguous expansion without activating either control", async () => {
  await page.evaluate(() => {
    const original = document.querySelector("#expand-button");
    const other = document.createElement("button");
    other.textContent = "Mehr anzeigen";
    other.onclick = () => {
      document.body.dataset.unsafeExpansion = "yes";
    };
    original.after(other);
  });
  await page.locator("#short").dblclick();
  await expect(page.getByRole("alert")).toContainText("Could not fully expand");
  await checkClipboard("clipboard sentinel");
  await expect(page.locator("#expand-button")).toBeVisible();
  await expect(page.locator("body")).not.toHaveAttribute(
    "data-unsafe-expansion",
  );
});

test("keeps disabled content categories independent", async () => {
  await setOptions({ copyComments: false });
  await page.locator("#comment").dblclick();
  await checkClipboard("clipboard sentinel");
  await page.locator("#reply").dblclick();
  await checkClipboard("Part 3 begins here.\nReply continuation.");
});

test("copies the directional caption layout used by the live Reel", async () => {
  await page.evaluate(() => {
    history.pushState({}, "", "/reel/fixture");
    const card = document.createElement("section");
    card.dataset.visualcompletion = "ignore-dynamic";
    card.innerHTML =
      '<video></video><span dir="auto"><div id="directional-intro">A full Reel story begins</div><div>Part 1… <button>See more</button></div></span><div id="outside-caption">Original audio</div>';
    document.querySelector("main").prepend(card);
    const span = card.querySelector("span");
    card.querySelector("button").onclick = () => {
      span.lastElementChild.innerHTML =
        "Part 1 continues here. <button>See less</button>";
    };
  });
  await page.locator("#directional-intro").dblclick();
  await checkClipboard("A full Reel story begins\nPart 1 continues here.");
  await page.locator("#outside-caption").dblclick();
  await checkClipboard("A full Reel story begins\nPart 1 continues here.");
  await expect(page.getByRole("alert")).toContainText(
    "No supported content detected.",
  );
});

test("copies the signed-in Reel caption from the player and comments sidebar", async () => {
  await page.evaluate(() => {
    history.pushState({}, "", "/reel/fixture");
    const reel = document.createElement("section");
    reel.innerHTML = `
      <div>
        <video></video>
        <div><div role="group" data-visualcompletion="ignore">
          <span dir="auto"><div id="overlay-title">Overlay caption.</div>
          <div>Continuation. <button>See less</button></div></span>
        </div></div>
      </div>
      <aside role="complementary">
        <span dir="auto"><div id="rail-title">Sidebar caption.</div>
        <div>Another paragraph. <button>See less</button></div></span>
        <article aria-label="Comment by Riley"><div id="rail-comment" data-testid="comment-body">Comment stays separate.</div></article>
      </aside>`;
    document.querySelector("main").prepend(reel);
  });
  await page.locator("#overlay-title").dblclick();
  await checkClipboard("Overlay caption.\nContinuation.");
  await page.locator("#rail-title").dblclick();
  await checkClipboard("Sidebar caption.\nAnother paragraph.");
  await page.locator("#rail-comment").dblclick();
  await checkClipboard("Comment stays separate.");
});

test("expands a photo viewer caption without including neighboring comments", async () => {
  await page.evaluate(() => {
    history.pushState({}, "", "/photo?fbid=123");
    const viewer = document.createElement("section");
    viewer.innerHTML = `
      <div role="main"><img alt="Photo"></div>
      <aside role="complementary">
        <div>Photo author</div>
        <span dir="auto" id="photo-story"><span id="photo-title">A photo story begins</span>… <button>See more</button></span>
        <article aria-label="Comment by Kai"><div data-testid="comment-body">A neighboring comment.</div></article>
      </aside>`;
    document.querySelector("main").prepend(viewer);
    viewer.querySelector("button").onclick = () => {
      viewer.querySelector("#photo-story").innerHTML =
        "A photo story begins with a full paragraph.<br><br>Second paragraph. <button>See less</button>";
    };
  });
  await page.locator("#photo-title").dblclick();
  await checkClipboard(
    "A photo story begins with a full paragraph.\n\nSecond paragraph.",
  );
});

test("copies every paragraph of a directional Part 2 comment and filters URL sentences", async () => {
  await page.evaluate(() => {
    const comment = document.createElement("article");
    comment.setAttribute("aria-label", "Comment by Story Author");
    comment.innerHTML = `
      <a href="/author">Story Author</a>
      <span dir="auto" id="story-comment">
        <div><div dir="auto" id="story-intro">PART 2: It started here.</div></div>
        <div><div dir="auto">Keep this sentence. Read https://example.com/story. Keep this ending.</div></div>
        <div><button>See more</button></div>
      </span>
      <button>Reply</button>`;
    document.querySelector("main").prepend(comment);
    comment.querySelector("#story-comment button").onclick = (event) => {
      event.target.parentElement.textContent = "The complete story ends here.";
    };
  });
  await page.locator("#story-intro").dblclick();
  await checkClipboard(
    "PART 2: It started here.\nKeep this sentence. Keep this ending.\nThe complete story ends here.",
  );
  await expect(page.getByRole("status")).toContainText("Comment copied!");
  await setOptions({ removeUrlSentences: false });
  await page.locator("#story-intro").dblclick();
  await checkClipboard(
    "PART 2: It started here.\nKeep this sentence. Read https://example.com/story. Keep this ending.\nThe complete story ends here.",
  );
});
