(() => {
  if (globalThis.fbQuickCopyLoaded) return;
  globalThis.fbQuickCopyLoaded = true;
  import(chrome.runtime.getURL("content/content.js"))
    .then(({ initialize }) => initialize())
    .catch((error) => {
      delete globalThis.fbQuickCopyLoaded;
      console.error("FB Quick Copy could not start.", error);
    });
})();
