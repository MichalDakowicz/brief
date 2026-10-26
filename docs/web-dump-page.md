# Dump page pass — 26 October 2026

This pass treats the routed Dump page as one unit: W201 capture, W202 filing and W203 Lately. Implementation references are `design/web/prototype/W201-dump-field.html` and its `capture-editor.js`, `capture-field.js`, `capture-fileit.js`, `capture-lately.js` and CSS modules. The prototype was also opened in the browser for visual comparison. Prototype fixture state and boundary events were replaced with existing application records, outbox operations, menus and navigation.

## Page changes

- Ported editor normalization and line splitting from the prototype, retaining production markdown text. Browser-generated font/span markup no longer makes live notes differ from restored notes. Raw Enter inserts a line; thought Shift+Enter inserts a note. Escape resolves pasted-list choices without losing focus. Selected text supports markdown formatting. Each pane has its own hint association. N focuses capture instead of toggling raw mode.
- Ported filing keyboard flow and wrapped-row navigation: editor → projects → kinds → Lately, with reverse Tab, arrows, Home/End, Enter submission and bracket shelf stepping. Chip focus survives rerenders. Manual kind can return to guessing; guessed mark sits inside the selected kind pill.
- Connected shelf creation/rename directly from filing, every-shelf selection and cross-shelf project search with no-match/empty states. Shelf stepping and chips use prototype timing. File landing feedback stays inside the capture column instead of also opening the shell drop overlay.
- Finished recent-row keyboard/range selection, native copy event, ordered-note copy, Escape return to capture, context-menu key and empty state. Added source picked folds, focus controls, arrival/drag styling, validated pin filing and undo that restores each brief's original destination.
- Serialized normal capture submissions across views using the browser lock. Revalidated text/filing state and durable attachment IDs/revisions before accepting. Two concurrent tab submissions were observed to produce one saved brief. New text entered during an in-flight save is preserved.
- Crop dialog traps focus, restores focus on close and lets Enter activate focused ratio controls instead of unexpectedly saving.

## Browser review

Local design fixture only; no synthetic writes to a production account.

| Review | Result |
| --- | --- |
| 1920 × 1080 desktop | Inspected full page: 600 px capture, 340 px Lately, note stems, filing pills and guessed kind. [Screenshot](screenshots/dump-page-1920.jpg). |
| 1920 desktop split | Inspected live and restored editors together; both show normalized 17 px notes. Narrow pane stacks Lately; sufficiently wide pane retains columns. [Screenshot](screenshots/dump-page-split-1920.jpg). |
| 1024 and 800 px | Inspected stacked layout, rail adaptation, wrapping pills and unobstructed capture controls. |
| 420 × 900 | Inspected capture, wrapping notes/pills, controls and Lately with bottom navigation; no horizontal overflow. [Screenshot](screenshots/dump-page-420.jpg). |
| Thought and raw capture | Keyboard project/kind selection, Enter save/undo, multiline paste keep/split, raw Enter and Ctrl+Enter batch/undo passed. |
| Editor and focus | N focus, note typography in both panes, selected-text bold markdown, project/kind roving focus and Tab routing passed. |
| Shelves | Created an empty shelf, verified empty state, renamed it, switched to every shelf and checked project search/no matches. |
| Lately | Three-row Shift+arrow range, one roving tab stop, selection clear, Escape return to editor and native Ctrl+C with actual clipboard contents passed. |
| Crop | Ratio activated with Enter without closing; Shift+Tab wrapped from first control to Use; crop save and removal passed. |
| Cross-view submit | Concurrent Enter in two tabs produced one saved capture; undo restored draft. |

83 web tests, production build/TypeScript and web lint/extension checks pass. New regressions cover pin filing validation/undo and submission validation against peer additions/crops/removals. Browser console showed no errors in the inspected page session.

Production acceptance remains open for crash/retry receipt deduplication, cross-device originals/crops, native shelf swipe/wheel, full OS drag/clipboard variants, every menu target/state and real-device reduced-motion checks. Normal cross-view submission serialization is not crash-safe exactly-once delivery. No deployment performed.
