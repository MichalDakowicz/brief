# Brief page — W501–502

26 October 2026 local page pass. Implementation references: `design/web/prototype/W501-brief-top.html`, `W502-brief-thread.html`, `brief-app.js`, `brief-pictures.js`, `thread-lines.js`, `thread-aside.js` and their CSS. The design boards were not used as implementation code. No deployment performed.

## Page changes

The routed Brief page now covers thought editing, property/action strips, covers, questions, lines and picture notes, documents, history, related briefs, debrief handoff and a missing-record fallback together. The existing 640 px main column and 300 px desktop aside remain; the aside stacks below the thread in narrow panes. Pending questions override the visible property/action state even when a stale brief row still says open or doing.

Thought fields grow to their contents, display the source keyboard hint and return focus after save/cancel. IME composition does not submit. A changed or missing brief rejects a stale wording save while preserving the editor draft. Ctrl+Enter on the thought opens the linked chat beside; it no longer starts thought editing. L opens the line composer. Existing state/kind/importance, filing, archive/drop and agent-chat routes remain bound to shared records.

Lines use one roving row tab stop, wrapped Up/Down, Home/End, native-field-safe context menus, Delete confirmation and Ctrl+C. Removing a user line keeps an explicit undo action until this Brief page is left. Ctrl+Z restores its original identity, position, image and caption, then focuses the restored row. Line editing rejects a removed or concurrently changed record.

The composer matches the prototype's collapsed add-line control and expanded field, keeps a per-brief browser draft, expands for multiline text and accepts picture selection, image paste and drop. Dropping on the thread adds picture notes; dropping elsewhere on the Brief adds covers. Each picture note pairs an ordinary searchable `brief_lines` caption with an `attachments` image using the same UUID. Both records are accepted in one durable batch after image bytes are stored. Multi-project filing preserves the pair in each copy. Removing a picture note deletes its association and caption together, and undo restores both. Existing retained attachment bytes support restore. Cover galleries exclude picture-note images.

Covers support focused Left/Right paging, dots, full view, download, first-picture ordering, crop and removal. Selection follows attachment identity through reorder. The full viewer handles removed pictures without indexing past its list. Cropping remembers the actual attachment being edited and rejects it if removed while the crop sheet is open. Copied attachment references can resolve the original local Blob through their unchanged storage path.

Document cards now expose open, beside, copy, detach and context-menu actions. Detach only removes the association; it never deletes a file. Attach supports undo, validates schemes and keeps source filenames such as `auth.ts` as repository paths. Links open beside through the existing preview route; repository paths hand off to Desk. History shows actual recorded counts and previous wording, and hides related briefs while expanded. Related rows use kind glyphs and state/agent labels. Pending-question buttons open the clicked question rather than always starting at the first question.

Both the state-strip done action and debrief “looks good” atomically update the Brief and acknowledge linked unread debriefs. Pending unanswered questions prevent completion. Opening an existing chat does not execute displayed prototype commands.

## Verification

- Browser-reviewed at 1920 × 1080, a 35% left split pane, 800 × 1000 and 420 × 900. Measured document width equals viewport width at 800 and 420 px. At 800 px the rail stays compact and docs stack below the thread.
- Saved thought with Enter, checked focus return; verified Ctrl+Enter opens the existing chat beside. Compared the page with the combined W502 prototype.
- Uploaded a picture note with a caption, reloaded and found both intact. Confirmed removal starts on Keep, then removed and restored the pair. Verified persistent Ctrl+Z undo restores the note row with exactly one row tab stop and focus on the restored row.
- Uploaded two covers, paged with Right, moved the second picture first without switching pictures, then paged the full viewer.
- Opened the second, note-only question from its own row; saved its answer and observed the first question remain pending. Inspected answered-note text in the thread.
- Expanded actual fixture history and previous wording. Detached and restored a repository association. Attached `auth.ts` and verified it remained a path.
- Confirmed debrief “looks good” switches back → done, acknowledges the debrief and shows Reopen. Checked missing-record fallback. No browser console errors in the reviewed app tab.
- 123 web tests pass, including nine new Brief regressions covering stale wording, parent existence, current append position, picture-note atomicity/failure, duplicate attachment IDs, paired removal, multi-project copies, debrief completion and document references. Production build/TypeScript and web lint pass.

Development-only `fixture=brief&preview=design` isolates multi-question/history review from normal preview data. Normal authenticated startup is unchanged.

## Evidence

- [Desktop page](screenshots/brief-page-1920.png)
- [Picture note and caption](screenshots/brief-picture-note.png)
- [History and previous wording](screenshots/brief-history-1920.png)
- [Brief beside its chat](screenshots/brief-page-split.png)
- [800 px compact layout](screenshots/brief-page-800.png)
- [420 px mobile layout](screenshots/brief-page-420.png)
- [Acknowledged debrief and done state](screenshots/brief-debrief-done.png)

## Remaining production acceptance

W501–502 remain unchecked. Real-device touch/native drag and clipboard cancellation, exhaustive menu/motion/zoom states, interrupted/offline/cross-device conflict recovery, durable exactly-once delivery and authenticated host execution still need acceptance. Picture-note placement must be adopted by other clients before claiming cross-client parity; the underlying image and caption already use existing shared tables. Line-removal undo intentionally lasts only while this Brief page stays mounted and is not crash-recovery history. Optimistic current-record checks do not provide a server-side compare-and-swap across devices.

History rendering uses server-provided events (the development fixture includes a recorded wording/state event); this pass did not add new history triggers or claim authenticated edit-history delivery. Acquired link descriptions/thumbnails, server-owned attachment ownership/cleanup and cross-device originals/crop recovery remain integration work. A Desk path handoff is not evidence that a file was opened on a real PC. No schema or backend changes were made in this pass.
