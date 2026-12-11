# Detection engine

The starting point is the event target, or the endpoints of a browser text selection. Interactive controls, private chat surfaces, hidden regions, and unsupported routes are excluded before detection. A disabled content category receives no copy action.

Detectors use marked comment or caption bodies, enclosing article and dialog boundaries, Reel context, and scoped directional markup. Comment and reply classification takes precedence inside a thread. Nested articles and competing body markers invalidate a candidate. The fallback requires both a story or description marker and directional text in a recognized article or dialog.

Each accepted result includes the element, type, confidence, detection method, expansion state, and available optional attribution. Confidence values express rule precedence and conservative acceptance. Update the selector rules and add a sanitized fixture when a Facebook variant needs support.

Expansion requires one visible recognized control inside the exact content element. The observer watches its parent for updates until the configured deadline. The candidate must remain in the same scope, retain its type and text prefix, and gain text. On failure, the extension asks the user to expand manually.

Text extraction walks the chosen subtree, ignoring controls, author metadata, and hidden text. It retains links as visible text, along with Unicode, paragraph boundaries, and line breaks. Formatting presets control whitespace independently of attribution. Character counts use grapheme clusters so a combined emoji counts as one character.
