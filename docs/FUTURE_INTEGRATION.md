# Future integration

The content detector returns a typed result with optional attribution. An explicit save or classify action could use the same expansion and cleaning stages, then pass the final result to a separate destination adapter. Keep destination authentication outside the content script and scoped to the selected action.

Potential destinations include Google Sheets, a NestJS REST API backed by PostgreSQL, ContentStudio, and an internal content management dashboard. Actions could classify an original caption, Part 2, Part 3, or a seeding comment, copy a post URL, prepare a complete spreadsheet row, or save a source record.

| Post URL         | Caption          | Part 2       | Cmt Seeding 1 | Cmt Seeding 2 | Cmt Seeding 3 | Status        |
| ---------------- | ---------------- | ------------ | ------------- | ------------- | ------------- | ------------- |
| Source permalink | Original caption | Continuation | Comment 1     | Comment 2     | Comment 3     | Review status |

For version 1.1, start with sanitized fixtures from verified Facebook layouts. Add reliable Reel and comment permalinks where the rendered markup exposes them, then consider a shortcut for copying only the source URL.
