# Architecture

The MV3 manifest injects one classic bootstrap into an isolated world. The bootstrap loads packaged ES modules by extension URL. Web-accessible resources are scoped to the same three HTTPS Facebook origins. The modules require no runtime dependencies or build step.

The content controller subscribes to validated local settings. It installs one set of delegated listeners for the active mode and aborts the listeners and any pending expansion when settings change. The master switch and Facebook switch both control event handling and toolbar state. Route checks guard each copy in the SPA.

The controller handles one transaction per tab. It resolves the target, optionally waits for a scoped expansion, extracts and formats the text, writes to the clipboard, then selects or highlights the text and updates the toast. The legacy clipboard fallback uses a short-lived text field and restores focus. The clipboard permission supports writes after the expansion wait. Selection failure uses a temporary outline, and clipboard failure has its own message.

The popup writes validated values to one local settings object. The service worker forwards the copy-selection command to the active tab and sets the icon and title when settings change. Shared settings validation preserves defaults and supports the original configuration keys.

See the Chrome documentation for the [content script isolation model](https://developer.chrome.com/docs/extensions/develop/concepts/content-scripts) and [web-accessible resources](https://developer.chrome.com/docs/extensions/reference/manifest/web-accessible-resources).
