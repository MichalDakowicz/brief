# Chat thread and composer — W601–602

26 October 2026 local whole-page pass. Implementation references: `design/web/prototype/W601-chat-thread.html`, `chat-layout.css`, `chat-stream.js`, `chat-stream.css`, `chat-waiting.css`, `composer-core.js`, `composer-pickers.js`, `composer.css` and `composer-queue.css`. Prototype code supplied the layout and interactions; design boards were not ported. No deployment performed.

## Page implementation

Direct chat routes now show a centered 720 px thread with the prototype header, user bubbles, agent copy, tool-step groups, code blocks, run status and composer. The Chats index remains a separate route. Header, stream and dock adapt to narrow panes without widening the document. Waiting content scrolls independently so an embedded question cannot cover the reply composer. The reply controls wrap at narrow widths, with the mobile navigation below the usable page.

Actual tool messages group into expandable steps, retain their output and expose recorded exit codes and copy actions. Code fences show actual code, diff colors, an available source path, copy and read-only review. Source path actions hand off to Desk; they do not execute displayed commands. Agent text supports safe inline code, bold and HTTP links. Message menus work from pointer or keyboard; quote appends to the existing draft. Attached Brief chips open their actual saved records beside the chat. Message-bound picture/file attachments retain previews, viewing and downloads. The chat-files menu also exposes retained files that have no current message association.

The composer grows to 140 px, retains Shift+Enter/IME behavior, file selection/paste/drop, image/file previews and browser dictation support. Dictation disables sending while listening and Escape discards its partial transcript. Microphone permission and actual speech input were not exercised. Existing agent/model/effort/access menus remain shared with New Chat, with the agent shown locked after the first send.

Dollar, at and slash pickers search actual Brief records, saved repository paths and configured PC commands. Insertion uses the caret range and preserves trailing text. Dollar/Tab switches between this project and other projects; Control+Enter on a path hands it to Desk beside. Inserted references carry stable record IDs and text ranges; ordinary edits shift untouched ranges and remove bindings that overlap an edit. Drafts persist text, references and queued-edit identity together, with compatibility for older text-only drafts. Command tokens insert text; this pass adds no command executor or fabricated file contents.

Sending serializes ordinary browser attempts per chat, waits for file-draft writes, rechecks the captured draft and files, validates the current chat/referenced records and accepts the message and its attachment metadata in one durable batch. Newly attached files have explicit IDs in the message payload. Accepted sends clear only the captured draft/files; newer peer edits remain. Focus returns to the composer. These guards do not constitute crash-safe exactly-once delivery or server-side conflict protection.

Queued messages have a tray, edit, steer, cancellation and undo. Up from an empty composer edits the last queued reply. Edits retain the original message ID, creation time, attachment associations and references, including after reload. Cancellation preserves the record and files; undo rejects if the message changed after cancellation. Steer remains a saved request awaiting host handling. There is no simulated automatic agent response.

Chat-only rewind reviews the captured transcript, rejects active or changed chats, returns the selected message to the composer, removes it and its successors from chat history, and clears the now-stale debrief/run summary. Attached files and references can remain in the draft. Undo restores the prior chat fields and messages. It does not roll back code. The dialog starts on Keep. Code rollback/checkpoint restore remains unavailable without host support; a recorded checkpoint is displayed without claiming a file restore occurred.

Stop now records `stop_requested_at` and shows “waiting for host acknowledgment”; it no longer changes a running chat to stopped before acknowledgment. Retrying an ended/failed chat requests a queued turn. Approval decisions revalidate the current chat, pending command and command text, guard duplicate local submissions, and reject after a stop request. An alternate note denies the command and saves a user instruction together. Pending approvals/questions use shared records; answered and denied records remain visible in the stream. Waiting keys are scoped to this chat, so unrelated questions no longer reset its dock.

## Browser and automated verification

- Compared the combined W601–602 prototype with the implementation. Reviewed 1920 × 1080, a 35% left split pane, 800 × 1000 and 420 × 900. Document scroll width equals viewport width at 800 and 420 px. Code output scrolls inside its own block.
- Inserted a Brief reference, restored the text/reference draft after reload, queued it, edited the same queued message after another reload, then steered it and observed its saved Brief chip in the transcript.
- Cancelled a queued reply and restored it through undo. Uploaded a picture and a source file, reloaded the draft, submitted a file-only steer and observed both attachments bound to that message. Reviewed retained chat files from the header menu.
- Expanded actual tool steps and failed-test output; opened code review without running the displayed command. Scrolled back and found Latest. Verified follow returns to a zero-pixel bottom gap after restored images load.
- Reviewed approval and question docks at 420 px. Denied the development approval, observed the question next, checked Later/Escape, submitted a choice plus note and observed the settled record. No command was allowed or executed during review.
- Reviewed ended-chat rewind with initial Keep focus; confirmed chat-only rewind returns the words to the draft, clears future messages/debrief and shows stopped. Tested failed-run retry, pending stop acknowledgment, empty and missing chats. Verified attached-Brief handoff opens a real split pane.
- A fresh tab loads with no browser console errors. Temporary development hot reloads produced context errors while Store imports were being edited; the fresh-load check followed the final repairs.
- 138 web tests pass, including 15 new chat regressions covering stable references/attachments, current-state send/retry, stale targets, range rebasing, legacy/queued drafts, queue actions and undo conflicts, stop request semantics, chat-only rewind validation and approval races. Production build/TypeScript, web lint and diff whitespace checks pass. New page modules and styles remain below 300 lines each.

The development-only `preview=design&fixture=chat` fixture isolates these checks. Authenticated startup and normal records remain the production path.

## Evidence

- [Desktop thread/composer](screenshots/chat-page-1920.png)
- [Split chat and Brief](screenshots/chat-page-split.png)
- [800 px compact layout](screenshots/chat-page-800.png)
- [420 px thread](screenshots/chat-page-420.png)
- [420 px approval](screenshots/chat-approval-420.png)
- [420 px question](screenshots/chat-question-420.png)
- [Chat-only rewind review](screenshots/chat-edit-review.png)
- [Stop request awaiting host](screenshots/chat-stop-request.png)

## Remaining production acceptance

W601–602 remain unchecked for full production acceptance. Host streaming, queue consumption/delivery receipts, cross-device compare-and-swap, crash/retry deduplication, permission enforcement, real PC stop/retry acknowledgments and checkpoint/code rollback still need authenticated integration. This pass stores queue/steer/cancel/reference metadata in the existing message payload; transport must consume and acknowledge that protocol before delivery can be claimed.

Saved-path pickers do not read the host filesystem or invent file previews. Provider model/capability discovery, exhaustive native file/clipboard/touch gestures, actual dictation permission/error paths, interrupted uploads, reconnect and device-level reduced-motion/zoom review remain open. Chat-only rewind retains attachment records and does not delete files; permanent ownership/cleanup remains server work. Tests cover local validation, not authorization across accounts. No database schema, host executor or deployment changes were made.

Next routed page: Chats index W701, followed by New Chat W702. Shared composer updates alone do not complete those page passes.
