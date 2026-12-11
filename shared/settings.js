export const DEFAULTS = Object.freeze({
  enabled: true,
  enableOnFacebook: true,
  triggerMode: "double-click",
  copyReelsCaptions: true,
  copyPostCaptions: true,
  copyComments: true,
  copyReplies: true,
  autoExpandSeeMore: true,
  expansionTimeout: 2500,
  highlightCopiedText: true,
  preserveLineBreaks: true,
  removeExcessiveBlankLines: false,
  trimWhitespace: true,
  removeUrlSentences: true,
  includeAuthorName: false,
  includeSourceUrl: false,
  showNotification: true,
  showCharacterCount: true,
  showWordCount: true,
  notificationDuration: 1800,
  playNotificationSound: false,
  theme: "system",
});

export const MODES = ["single-click", "double-click", "alt-click", "hover"];
export const DURATIONS = [1000, 1500, 1800, 2500, 3000];
export const THEMES = ["system", "light", "dark"];
export const SETTINGS_KEY = "settings";

const legacyKeys = {
  copyReelsCaptions: "copyReels",
  copyPostCaptions: "copyPosts",
  autoExpandSeeMore: "autoExpand",
  includeAuthorName: "includeAuthor",
  playNotificationSound: "playSound",
};
const legacyModes = {
  single: "single-click",
  double: "double-click",
  alt: "alt-click",
  hover: "hover",
};

export function validateSettings(stored = {}) {
  const raw = stored ?? {};
  const validated = { ...DEFAULTS };
  for (const key of Object.keys(DEFAULTS)) {
    const value = raw[key] ?? raw[legacyKeys[key]];
    if (typeof DEFAULTS[key] === "boolean" && typeof value === "boolean") {
      validated[key] = value;
    }
  }
  const mode = raw.triggerMode ?? legacyModes[raw.trigger];
  if (MODES.includes(mode)) validated.triggerMode = mode;
  if (THEMES.includes(raw.theme)) validated.theme = raw.theme;
  if (DURATIONS.includes(raw.notificationDuration)) {
    validated.notificationDuration = raw.notificationDuration;
  }
  if (
    Number.isInteger(raw.expansionTimeout) &&
    raw.expansionTimeout >= 100 &&
    raw.expansionTimeout <= 10000
  ) {
    validated.expansionTimeout = raw.expansionTimeout;
  }
  return validated;
}

export async function readSettings() {
  const stored = await chrome.storage.local.get(null);
  return validateSettings(stored[SETTINGS_KEY] ?? stored);
}

export function watchSettings(onChange) {
  let revision = 0;
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && SETTINGS_KEY in changes) {
      revision++;
      onChange(validateSettings(changes[SETTINGS_KEY].newValue));
    }
  });
  const initial = revision;
  return readSettings().then((settings) => {
    if (revision === initial) onChange(settings);
  });
}
