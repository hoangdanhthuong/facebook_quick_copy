# Local privacy

FB Quick Copy reads the rendered content around a user-selected Facebook text block and writes plain text to the system clipboard. Settings live in Chrome's local extension storage. Copying requires a user action. The optional author and source settings append visible attribution when available.

The extension uses two permissions. **storage** saves preferences. **clipboardWrite** writes after asynchronous expansion. The runtime has no backend, remote code, telemetry, clipboard reading, or data transmission. It excludes Messenger and Facebook Messages routes and guards known chat surfaces on Facebook pages. It has no hooks for credentials, cookies, private APIs, or browsing history.

The system clipboard is shared with the operating system and apps according to the device's clipboard settings. Pasting into a sheet or another service uses that destination's own sharing and storage controls.
