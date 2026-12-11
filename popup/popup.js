import {
  DEFAULTS,
  DURATIONS,
  MODES,
  SETTINGS_KEY,
  THEMES,
  watchSettings,
} from "../shared/settings.js";

const fields = new Map();
const colorScheme = matchMedia("(prefers-color-scheme: dark)");
const status = document.querySelector("#status");
const feedback = document.querySelector("#feedback");
let current = { ...DEFAULTS };

const groups = {
  general: [
    ["enabled", "Enable Quick Copy"],
    ["enableOnFacebook", "Enable on Facebook"],
    [
      "triggerMode",
      "Copy trigger",
      MODES,
      [
        "Single click",
        "Double click",
        "Alt / Option + click",
        "Hover copy button",
      ],
    ],
  ],
  content: [
    ["copyReelsCaptions", "Reels captions"],
    ["copyPostCaptions", "Text, photo and video posts"],
    ["copyComments", "Comments"],
    ["copyReplies", "Comment replies"],
  ],
  copy: [
    [
      "preset",
      "Formatting preset",
      ["original", "compact", "custom"],
      ["Original formatting", "Compact formatting", "Custom"],
    ],
    ["autoExpandSeeMore", "Auto expand See more"],
    ["expansionTimeout", "Expansion timeout (ms)"],
    ["highlightCopiedText", "Highlight copied text"],
    ["preserveLineBreaks", "Preserve original line breaks"],
    ["removeExcessiveBlankLines", "Remove excessive blank lines"],
    ["trimWhitespace", "Trim whitespace"],
    ["removeUrlSentences", "Remove sentences with URLs"],
    ["includeAuthorName", "Include author name"],
    ["includeSourceUrl", "Include source URL"],
  ],
  notification: [
    ["showNotification", "Show copy notification"],
    ["showCharacterCount", "Show character count"],
    ["showWordCount", "Show word count"],
    ["playNotificationSound", "Play notification sound"],
    [
      "notificationDuration",
      "Notification duration",
      DURATIONS,
      DURATIONS.map((value) => value + " ms"),
    ],
  ],
  appearance: [["theme", "Theme", THEMES, ["System", "Light", "Dark"]]],
};

for (const [group, rows] of Object.entries(groups)) {
  const container = document.getElementById(group + "-fields");
  for (const [key, title, choices, captions] of rows) {
    const label = document.createElement("label");
    label.textContent = title;
    const input = document.createElement(choices ? "select" : "input");
    input.name = key;
    if (choices) {
      for (const [index, value] of choices.entries())
        input.add(new Option(captions[index], value));
      if (key === "preset") input.options[2].disabled = true;
    } else if (key === "expansionTimeout") {
      input.type = "number";
      input.min = 100;
      input.max = 10000;
      input.required = true;
    } else {
      input.type = "checkbox";
    }
    fields.set(key, input);
    label.append(input);
    container.append(label);
  }
}

function applyTheme() {
  document.documentElement.dataset.theme =
    current.theme === "system"
      ? colorScheme.matches
        ? "dark"
        : "light"
      : current.theme;
}
colorScheme.addEventListener("change", applyTheme);

function render(settings) {
  current = settings;
  for (const [key, control] of fields) {
    if (control.type === "checkbox") control.checked = settings[key];
    else if (key !== "preset") control.value = settings[key];
  }
  fields.get("preset").value =
    settings.preserveLineBreaks && settings.trimWhitespace
      ? settings.removeExcessiveBlankLines
        ? "compact"
        : "original"
      : "custom";
  const active = settings.enabled && settings.enableOnFacebook;
  status.dataset.active = active;
  status.textContent = active ? "Enabled" : "Disabled";
  applyTheme();
}

function save(settings, confirmation = "") {
  render(settings);
  void chrome.storage.local
    .set({ [SETTINGS_KEY]: settings })
    .then(() => {
      feedback.textContent = confirmation;
    })
    .catch(() => {
      feedback.textContent = "Settings could not be saved.";
    });
}

document.querySelector("form").addEventListener("change", ({ target }) => {
  const { name, type, value } = target;
  if (!fields.has(name)) return;
  if (!target.checkValidity()) return render(current);
  if (name === "preset") {
    return save({
      ...current,
      preserveLineBreaks: true,
      trimWhitespace: true,
      removeExcessiveBlankLines: value === "compact",
    });
  }
  const setting =
    type === "checkbox"
      ? target.checked
      : typeof DEFAULTS[name] === "number"
        ? Number(value)
        : value;
  save({ ...current, [name]: setting });
});
document
  .querySelector("form")
  .addEventListener("submit", (event) => event.preventDefault());
document
  .querySelector("#reset")
  .addEventListener("click", () =>
    save({ ...DEFAULTS }, "Default settings restored."),
  );
document.querySelector("#shortcuts").addEventListener("click", () => {
  void chrome.tabs
    .create({ url: "chrome://extensions/shortcuts" })
    .catch(() => {
      feedback.textContent =
        "Open chrome://extensions/shortcuts to edit shortcuts.";
    });
});
document.querySelector("#version").textContent =
  "Version " + chrome.runtime.getManifest().version;
render(current);
void watchSettings(render).catch(() => {
  feedback.textContent = "Settings could not be loaded.";
});
