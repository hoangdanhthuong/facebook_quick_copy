# Testing

Run **npm ci**, **npx playwright install chromium**, and **npm test**. Unit tests cover validation, legacy configuration, formatting, and Unicode counts. Browser tests start a persistent Chromium context, load the unpacked extension, and intercept all navigation to the Facebook fixture origin locally. They exercise extension-world clipboard writes past an asynchronous expansion, actual storage, popup persistence, and the interaction modes.

## Live Facebook checklist

- [ ] Install from the release ZIP and pin the toolbar icon. Check the extension card for errors and open the popup.
- [ ] Double-click inside captions in the feed, Page, Group, permalink, photo viewer, and video viewer. Compare the clipboard and highlight to the text.
- [ ] Open a Reel directly and from a modal. Verify caption, expanded caption, comment, and reply separately.
- [ ] Copy Part 2 and Part 3 from neighboring and nested comments. Check character counts, emoji, links, and paragraph layout.
- [ ] Test a long caption and long comment with **See more** and **Xem thêm**. Confirm only the chosen control expands. Verify the timeout message if expansion does not finish.
- [ ] Change each trigger mode and verify settings immediately. Move the pointer between the hover button and nearby Facebook controls.
- [ ] Click a profile link, reaction, input, video control, and chat message. Drag-select a phrase. Check normal Facebook behavior and clipboard contents.
- [ ] Toggle both enable switches and verify the toolbar icon and absence of extension UI. Check the two configurable keyboard shortcuts.
- [ ] Verify dark/light themes, reset, sound, source URL, author, and paste into one cell in Google Sheets.
- [ ] Repeat on Chrome and Edge across macOS, Windows, and Linux.
