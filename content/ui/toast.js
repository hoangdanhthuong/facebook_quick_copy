let active;
let timer;

export function clearToast() {
  clearTimeout(timer);
  active?.remove();
  active = null;
}

export function notify(title, settings, { detail = "", error = false } = {}) {
  if (!settings.showNotification) return;
  clearToast();
  const host = document.createElement("div");
  const shadow = host.attachShadow({ mode: "open" });
  const style = document.createElement("style");
  style.textContent = [
    ":host{position:fixed;top:16px;right:16px;z-index:2147483647;pointer-events:none}",
    ".card{display:flex;align-items:flex-start;gap:10px;max-width:min(310px,82vw);padding:12px 15px;border-radius:12px;background:#fff;color:#162235;border:1px solid #ccd8eb;box-shadow:0 6px 24px #12284e26;font:600 14px/1.4 system-ui}",
    ".dark{background:#1b2534;color:#eef4ff;border-color:#35425a}",
    ".icon{color:#096a46}.dark .icon{color:#6ae6b4}.error .icon{color:#b63037}.dark.error .icon{color:#ff9499}",
    ".detail{margin-top:2px;font-size:12px;font-weight:400}",
  ].join("");
  const card = document.createElement("div");
  const dark =
    settings.theme === "dark" ||
    (settings.theme === "system" &&
      matchMedia("(prefers-color-scheme: dark)").matches);
  card.className = "card" + (dark ? " dark" : "") + (error ? " error" : "");
  card.setAttribute("role", error ? "alert" : "status");
  const icon = document.createElement("span");
  icon.className = "icon";
  icon.setAttribute("aria-hidden", "true");
  icon.textContent = error ? "!" : "✓";
  const body = document.createElement("div");
  body.textContent = title;
  if (detail) {
    const description = document.createElement("div");
    description.className = "detail";
    description.textContent = detail;
    body.append(description);
  }
  card.append(icon, body);
  shadow.append(style, card);
  document.documentElement.append(host);
  active = host;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduced) {
    const duration = settings.notificationDuration;
    card.animate(
      [
        { opacity: 0 },
        { opacity: 1, offset: 120 / duration },
        { opacity: 1, offset: 1 - 140 / duration },
        { opacity: 0 },
      ],
      { duration },
    );
  }
  timer = setTimeout(clearToast, settings.notificationDuration);
}

export function prepareSound(enabled) {
  if (!enabled || !globalThis.AudioContext) return () => {};
  let audio;
  try {
    audio = new AudioContext();
    void audio.resume().catch(() => {});
  } catch {
    return () => {};
  }
  return (success) => {
    if (!success || audio.state !== "running") {
      void audio.close().catch(() => {});
      return;
    }
    const tone = audio.createOscillator();
    const volume = audio.createGain();
    tone.frequency.value = 740;
    volume.gain.setValueAtTime(0.06, audio.currentTime);
    volume.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.14);
    tone.connect(volume).connect(audio.destination);
    tone.onended = () => void audio.close().catch(() => {});
    tone.start();
    tone.stop(audio.currentTime + 0.15);
  };
}
