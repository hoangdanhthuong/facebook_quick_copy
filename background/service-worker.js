import {
  readSettings,
  SETTINGS_KEY,
  watchSettings,
} from "../shared/settings.js";

let actionRevision = 0;
const iconCache = new Map();

async function loadIcon(folder, size) {
  const response = await fetch(
    chrome.runtime.getURL(folder + "/icon-" + size + ".png"),
  );
  if (!response.ok)
    throw new Error("Could not load the FB Quick Copy toolbar icon.");
  const bitmap = await createImageBitmap(await response.blob());
  try {
    const canvas = new OffscreenCanvas(size, size);
    const context = canvas.getContext("2d");
    context.drawImage(bitmap, 0, 0);
    return context.getImageData(0, 0, size, size);
  } finally {
    bitmap.close();
  }
}

async function updateAction(settings) {
  const revision = ++actionRevision;
  const active = settings.enabled && settings.enableOnFacebook;
  const folder = active ? "icons" : "icons/disabled";
  if (!iconCache.has(folder)) {
    iconCache.set(
      folder,
      Promise.all([loadIcon(folder, 16), loadIcon(folder, 32)]),
    );
  }
  try {
    const [small, large] = await iconCache.get(folder);
    if (revision !== actionRevision) return;
    await Promise.all([
      chrome.action.setIcon({ imageData: { 16: small, 32: large } }),
      chrome.action.setTitle({
        title: "FB Quick Copy · " + (active ? "Enabled" : "Disabled"),
      }),
    ]);
  } catch (error) {
    iconCache.delete(folder);
    console.error(error);
  }
}

void watchSettings(updateAction).catch(console.error);
chrome.runtime.onInstalled.addListener(
  () => void readSettings().then(updateAction).catch(console.error),
);
chrome.commands.onCommand.addListener((command) => {
  if (command === "toggle-copy") {
    void (async () => {
      const settings = await readSettings();
      await chrome.storage.local.set({
        [SETTINGS_KEY]: { ...settings, enabled: !settings.enabled },
      });
    })().catch(console.error);
  }
  if (command === "copy-selection") {
    void chrome.tabs
      .query({ active: true, currentWindow: true })
      .then(([tab]) => {
        if (tab?.id !== undefined)
          return chrome.tabs
            .sendMessage(tab.id, { type: "copy-selection" })
            .catch(() => {});
      })
      .catch(console.error);
  }
});
