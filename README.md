# FB Quick Copy

FB Quick Copy 1.0.3 copies the Facebook caption, post, comment, or reply you choose. Double-click a word, confirm the selection, then paste into Google Sheets or another app. The extension uses Chrome Manifest V3 and runs locally.

## Install in Chrome

1. Extract **FB-Quick-Copy-v1.0.3.zip**. If you have the project files, you can load the project folder directly.
2. Open Chrome and enter **chrome://extensions** in the address bar. On Edge, use **edge://extensions**.
3. Turn on **Developer mode**, choose **Load unpacked**, and select the folder containing **manifest.json**.
4. Open the Extensions menu in the toolbar and pin **FB Quick Copy**.
5. Open Facebook. Refresh Facebook tabs that were already open.
6. Double-click a word in a caption or comment. When the copy succeeds, paste the text into Google Sheets with **Ctrl+V** or **Cmd+V**.

To put multiline text in a single cell, enter cell edit mode before pasting.

## Settings and shortcuts

Open the toolbar popup. **Copy trigger** offers single click, double click, Alt/Option + click, and a hover button. Use **Enable Quick Copy** to pause the extension or **Enable on Facebook** to turn off site handling. Changes apply to open Facebook tabs. Expand **Copy settings** or **Notifications** to change formatting, expansion, highlighting, counts, duration, or sound. **Reset to defaults** restores the initial settings.

| Shortcut           | Action                                                         |
| ------------------ | -------------------------------------------------------------- |
| Alt/Option+Shift+C | Toggle Quick Copy                                              |
| Alt/Option+Shift+X | Copy the supported block containing the current text selection |

Enter **chrome://extensions/shortcuts** (or **edge://extensions/shortcuts**) to assign shortcuts that work with your browser and OS. The defaults may be reserved by other software.

If the extension cannot expand a caption, open **See more** manually and copy again. With auto-expand disabled, the toast identifies the copy as visible text. When clipboard access fails, use the selected text and your normal copy shortcut. If native range selection would include inline interface text, a temporary outline identifies the copied block.

**Remove sentences with URLs** is on by default. Turn it off under **Copy settings** to retain links in the story. **Include source URL** controls the separate attribution line.

## Update or report a problem

Replace the files in the folder previously loaded, click **Reload** on the extension card, and refresh Facebook tabs. For updates extracted into a new folder, use **Load unpacked** on that folder. You can remove the previous install after confirming the new one works.

When reporting a detection issue, include the browser version, Facebook view (feed, post, photo, video, or Reel), interface language, content type, expansion state, and trigger mode. A sanitized description of the layout helps reproduce it. Keep account information and private content out of the report.

## Development

Use Node.js 22 or newer. The release script also uses the system **zip** and **unzip** commands.

    npm ci
    npx playwright install chromium
    npm run lint
    npm run format:check
    npm test
    npm run release

| Path          | Purpose                                                                      |
| ------------- | ---------------------------------------------------------------------------- |
| manifest.json | MV3 permissions, match patterns, action, and commands                        |
| background/   | Service worker and toolbar state                                             |
| content/      | Delegated interaction, detectors, copy engines, and page UI                  |
| popup/        | Settings panel                                                               |
| shared/       | Defaults and settings validation                                             |
| icons/        | Toolbar and extension PNGs                                                   |
| tests/        | Unit tests, Playwright integration tests, and local Facebook-shaped fixtures |
| scripts/      | Icon generation and release packaging                                        |
| docs/         | Design, test checklist, privacy, and extension points                        |
| dist/         | Installable release ZIP                                                      |

The automated browser suite uses local HTML under intercepted Facebook URLs. Live Facebook and additional browser/OS combinations require manual verification. Layouts with insufficient semantic evidence are rejected. The hover button requires room beside the text block, and optional attribution depends on the markup available in the current view.

See [Architecture](docs/ARCHITECTURE.md), [Detection](docs/DETECTION_ENGINE.md), [Manual testing](docs/TESTING.md), [Privacy](docs/PRIVACY.md), and [Future integration](docs/FUTURE_INTEGRATION.md).
