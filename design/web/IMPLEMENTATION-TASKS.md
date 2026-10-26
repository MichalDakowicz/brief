# Web implementation tasks

All active web component boards now have prototypes. Combined prototypes cover the sources below. W00 is the catalog, not another product screen. W1102 outside-capture UI is scrapped by user decision; its retirement note is in the head of W1103 source and prototype. Do not implement W1102's retired UI. This list records production work; completed prototypes do not imply production features are implemented or accepted.

Desktop repair progress and browser evidence: [25 October fullscreen pass](../../docs/web-desktop-repair.md). Primary viewport: 1920 × 1080. Composite items below remain unchecked where acceptance is partial.

Primary release: [26 October, W201–203 / W301 / W302 / W501–502](../../docs/web-priority-release.md). Includes per-screen changes, browser evidence and remaining parity gaps.

## File-by-file prototype parity

Implementation workflow: deliver whole routed pages, including their component boards, before moving to the next page. Use the cleaner HTML/CSS/JavaScript in `prototype/` as the implementation reference; `.dc.html` boards are design context, not the code to port. Record one page review covering layout, states, interactions and responsive behavior together.

Current page pass: **Chats index (W701)** — prototype sidebar/rows, grouped actual chats, project/agent scopes, real transcript search/excerpts/counts, roving keyboard flow, rename, archive/restore/undo and honest scoped stop requests. Browser-reviewed at 1920 px, split desktop, 800 px and 420 px. [Page evidence](../../docs/web-chats-index-page.md). Next routed page: **New Chat (W702)**; W304 remains part of Shelf editor acceptance. Previous passes: [Chat thread/composer](../../docs/web-chat-page.md), [Brief](../../docs/web-brief-page.md), [Inbox](../../docs/web-inbox-page.md), [Project list/board](../../docs/web-project-page.md), Shelf (W301), [Dump](../../docs/web-dump-page.md). Production acceptance boxes below retain specific integration/native-input work still outstanding.

Complete files one at a time, fullscreen desktop first. Check a file only after its UI matches the source/prototype (geometry, typography, colors, artwork, glyphs, states and motion), its interactions work with application records, and browser verification is recorded. Functional repairs alone do not complete a file. Checked subitems record shipped, specifically verified portions; unchecked parent boxes mean full file acceptance is still open. The feature checklists below remain separate integration requirements. Evidence: [primary release report](../../docs/web-priority-release.md).

- [ ] [W001 — rail](W001-rail.dc.html)
- [ ] [W002 — palette](W002-palette.dc.html)
- [ ] [W003 — panes](W003-panes.dc.html)
- [ ] [W004 — overlays](W004-overlays.dc.html)
- [ ] [W101 — login](W101-login.dc.html)
- [ ] [W201 — dump field](W201-dump-field.dc.html) — partial, desktop core released
  - [x] Shipped desktop 600 px capture field, note stems, raw bullets and source hint/drop controls.
  - [x] Fixed source CSS overriding pane-width layout: narrow panes stack Lately below capture, attachment chips wrap and small-pane hint controls reflow. Visually inspected split view with attachments, 319 px capture width and full-width 600/340 px columns; build/lint pass. [Screenshot](../../docs/screenshots/capture-split-fixed.jpg).
  - [x] Browser-verified thought plus notes, raw Enter/Ctrl+Enter, multi-project batch submission, undo and text persistence after reload.
  - [x] Browser-verified unsent attachment restore after reload, file-only submission, undo/reload and removal; ordered draft writes and restore-race regression tests added. Evidence: [draft recovery follow-up](../../docs/web-capture-drafts.md).
  - [x] Preserved original picture, normalized crop box, rotation and ratio in local drafts and submitted attachments; browser-verified draft reload and brief recrop. Evidence: [crop persistence follow-up](../../docs/web-capture-drafts.md#picture-crop-persistence).
  - [x] Added atomic attachment-draft edits with stable identities/revisions and same-tab/cross-tab refresh; browser-verified concurrent additions, peer removal, split-pane updates and stale-crop rejection. Evidence: [shared draft follow-up](../../docs/web-capture-drafts.md#shared-attachment-drafts).
  - [x] Whole-page prototype pass: canonical editor line splitting, matching live/restored note typography, selected-text markdown, paste split/keep, N focus, raw batch save/undo, crop focus trap and normal cross-view submission serialization/revalidation. [Page evidence](../../docs/web-dump-page.md).
  - [ ] Finish crash/retry receipt deduplication, cross-device crop/original recovery and native file/clipboard/gesture acceptance.
- [ ] [W202 — file it](W202-file-it.dc.html) — partial, desktop core released
  - [x] Shipped project/kind pills, shelf switching/stepping, guessed/manual kind and unfiled destination.
  - [x] Browser-verified project filing and modifier-click multi-project filing.
  - [x] Whole-page prototype pass: every-shelf view, cross-shelf search/no matches, real shelf create/rename, empty shelf, roving/wrapped chip focus, editor/project/kind/history Tab flow and manual-kind reset. [Page evidence](../../docs/web-dump-page.md).
  - [ ] Complete native swipe/wheel shelf gestures and exhaustive keyboard/motion acceptance.
- [ ] [W203 — lately](W203-lately.dc.html) — partial, desktop core released
  - [x] Shipped 340 px lately column, source row typography/glyphs and hover actions.
  - [x] Browser-verified newly captured records appearing in lately and opening their saved brief.
  - [x] Whole-page prototype pass: roving recent-row focus, Home/End, Shift+arrow ranges, X/select-all/clear, native copy event with ordered notes, context-menu key, empty state, picked folds/arrival motion and undoable pin filing. [Page evidence](../../docs/web-dump-page.md).
  - [ ] Complete real pointer drag/pin, every menu target/state and reduced-motion device acceptance.
- [ ] [W301 — shelf](W301-shelf.dc.html) — partial, desktop core released
  - [x] Shipped fitted grid, source folder artwork, pin/count badges and wrapped folder outlines; browser-verified opening/collapse.
  - [x] Browser-verified project creation after pins, arrival corner and keyboard editor shortcut.
  - [x] Shipped source project editor, custom colours and uploaded SVG/picture artwork; browser-verified colour save/reopen and picture recrop.
  - [x] Whole-page prototype pass: custom pointer ghost/slot, persisted reorder within shelf/folder/pin bands, project-to-folder and breadcrumb moves, keyboard reorder and undo; folder flight/grid movement and one roving tile tab stop with spatial arrows/Home/End. SVG gallery reuses up to twelve sanitized uploads across projects and reloads. Pin/shelf menu changes and brief filing support undo.
  - [x] Browser-verified actual pointer reorder, folder drop/undo and breadcrumb drop/undo; folder Space/Enter, keyboard folder reorder/undo, SVG upload/reuse/reload, empty-shelf creation, project drop with initial Keep focus and undo. Visually inspected [1920 desktop](../../docs/screenshots/shelf-page-1920.jpg), [split view](../../docs/screenshots/shelf-page-split.jpg), [420 px grid](../../docs/screenshots/shelf-page-420.jpg) and [uploaded-icon editor](../../docs/screenshots/shelf-icon-gallery.jpg). A fresh tab starts without console errors. All 91 web tests, production build/TypeScript and web lint pass; eight new regressions cover reorder boundaries, move/undo integrity and gallery reuse.
  - [ ] Finish exact per-frame folder-motion parity, OS/touch drag cancellation and interrupted/reconnect/cross-device editor acceptance; validate every menu/state on real devices. Parent remains open for full production acceptance. This local page pass was not deployed.
- [ ] [W302 — project](W302-project.dc.html) — partial, desktop core released
  - [x] Shipped 640 px project column, header/activity pill, collapsed capture prompt, grouped rows and full-height figures.
  - [x] Browser-verified inline capture saving to current project and collapsing after success; clicking the prompt now autofocuses the field and accepts immediate typing.
  - [x] Browser-verified grouping changes, glitch filtering, filter removal and return to state grouping.
  - [x] Whole-page prototype pass with W303: pointer up-next reorder/state/finished targets, keyboard reorder and undo, compact sticky header, filtered finished/archive counts, kind/day finished visibility, cross-section keyboard navigation, range selection and one roving row tab stop. Equal-position captures retain visible recency order. [Page evidence](../../docs/web-project-page.md).
  - [x] Browser-verified list reorder/undo, compact scroll header, finished disclosure, split desktop and 420 px layout. Shared state menus now atomically resolve unread debriefs and undo restores both brief and chat fields; browser-verified back → done → undo.
  - [ ] Finish native touch/OS drag and interrupted-gesture acceptance, exhaustive menus/answers/capture states, real-device motion parity and offline/reconnect/cross-device recovery. This local pass was not deployed.
- [ ] [W303 — board](W303-board.dc.html) — whole-page local pass, production acceptance open
  - [x] Ported prototype header/artwork, 280 px lanes, source card typography, scrolling lane bodies, 52 px folded lanes and wrapped narrow header. State/kind grouping, figures, shared selection/actions and independent axis folds use actual records.
  - [x] Pointer ghost/slot and edge scroll support in-lane reorder and permitted state/kind movement with undo. Agent-owned destinations and unanswered-question state moves remain blocked; explicit moves do not start agents. Back/debrief acknowledgment is atomic with state moves. Added 200 ms row movement respecting reduced motion.
  - [x] Browser-verified state move/undo, pointer reorder/undo, keyboard kind move/undo, grouping/fold reload, 1920 px and 420 px geometry. 101 tests, build/TypeScript and lint pass; ten new Project regressions cover filtered/finished visibility, fold isolation, move validation, debrief resolution and reorder integrity. [Page evidence](../../docs/web-project-page.md).
  - [ ] Finish native touch/OS drag, interrupted/reconnect/cross-device acceptance, exhaustive per-target menus and real-device per-frame/reduced-motion review. No deployment performed.
- [ ] [W304 — folder options](W304-folder-options.dc.html)
- [ ] [W401 — inbox](W401-inbox.dc.html) — whole-page local pass, production acceptance open
  - [x] Whole routed-page pass with W402–403: prototype 640 px column, needs-you/to-brief counts, date/type grouping, source rows/actions/picked folds, empty state and arrival/movement styling. Actual pending approvals link to existing chat review.
  - [x] Page-wide roving focus, cross-section ranges, F filing/S sorting, native copy, target-specific menus, destructive confirmation/undo and mouse/pen project-pin filing/undo. Browser-verified one row tab stop, mixed waiting/eligible selection, actual pin drop and sort focus retention.
  - [x] Browser-reviewed desktop, split, 420 px and empty states. 114 tests, build/TypeScript and lint pass; thirteen new Inbox regressions. [Page evidence](../../docs/web-inbox-page.md).
  - [ ] Finish native OS/touch/interrupt acceptance, exhaustive device/zoom/reduced-motion variants, source metadata acquisition and cross-device/offline conflict recovery. No deployment performed.
- [ ] [W402 — filing](W402-filing.dc.html) — whole-page local pass, production acceptance open
  - [x] Ported anchored 340 px filing popover, shelf/every-shelf search, keyboard choice and no-match/new-project confirmation. Real creation plus filing preserves pin ordering in one transaction; undo restores prior records. Stale/archived briefs, removed projects/shelves and duplicate names reject before writes.
  - [x] Batch and modifier-click multi-project filing retain shared dependent-record copy behavior. Browser-verified two-project filing/undo, create-and-file/undo, creation Escape and 420 px viewport-edge placement. [Page evidence](../../docs/web-inbox-page.md).
  - [ ] Finish native suggestion/clipboard/device acceptance, cross-tab/cross-device concurrent edits and interrupted/reconnect receipt recovery.
- [ ] [W403 — answering](W403-answering.dc.html) — whole-page local pass, production acceptance open
  - [x] Ported source answer sheet, numbered multi-picks, note-only answers, visible paging/bracket navigation, option-to-note Tab, dynamic send label, readable expanding notes and per-question persistent drafts. Shared records/outbox validate question state, parent and choices; send guard prevents duplicate local events.
  - [x] Browser-verified picks/note across paging and reload, first-answer advance with remaining question pending, wave-off Keep/Escape/focus return, final-question removal and mobile note-only submission. No agent execution or host delivery is claimed. [Page evidence](../../docs/web-inbox-page.md).
  - [ ] Finish crash/retry/cross-device answer deduplication and receipts, authenticated host approval/stop/retry integration and exhaustive real-device keyboard/motion acceptance.
- [ ] [W501 — brief top](W501-brief-top.dc.html) — partial, desktop core released
  - [x] Shipped sticky header, 24 px thought, three property pills and source action circles/state strips.
  - [x] Browser-verified thought save/reload, Escape cancellation followed by another save, done/reopen and related-brief navigation.
  - [x] Browser-verified picture upload, crop, full viewer, original retained locally for recrop, removal and undo.
  - [x] Persisted cover crop coordinates, rotation and ratio locally before accepting replacement; browser-verified reload, repeated recrop from original and undo restoring prior crop. Evidence: [crop persistence follow-up](../../docs/web-capture-drafts.md#picture-crop-persistence).
  - [x] Whole-page prototype pass with W502: growing thought editor/focus return and stale-wording rejection, authoritative pending-question state, identity-stable cover paging/reorder, live viewer removal handling, captured crop target and Ctrl+Enter chat handoff. Browser-reviewed desktop, split, 800 px and 420 px. [Page evidence](../../docs/web-brief-page.md).
  - [ ] Finish cross-device crop/original recovery, server-side concurrent edit protection and native drag/state/menu/motion acceptance. No deployment performed.
- [ ] [W502 — brief thread](W502-brief-thread.dc.html) — partial, desktop core released
  - [x] Shipped source line layout/hover controls and browser-verified append, edit, removal confirmation, undo and reload persistence.
  - [x] Shipped inline link/repo-path attachment and compact related briefs; browser-verified attaching a repo path and reopening a related brief.
  - [x] Whole-page prototype pass: durable paired picture notes/captions, paste/drop/picker inputs, multi-project pair copies, roving thread keys and page-lifetime removal undo, doc open/beside/copy/detach/undo and safe reference parsing, actual history/related rows, targeted questions and atomic done/debrief acknowledgment. Browser-verified note reload/remove/restore, question handoff, cover paging, docs/history and debrief completion. 123 tests, build/TypeScript and lint pass. [Page evidence](../../docs/web-brief-page.md).
  - [ ] Finish acquired link metadata, other-client picture-note placement, server edit-history delivery, native input/motion, host and cross-device/live-conflict acceptance. No deployment performed.
- [ ] [W601 — chat thread](W601-chat-thread.dc.html) — whole-page local pass, production acceptance open
  - [x] Prototype 720 px routed thread with actual grouped tool logs/exit codes, code copy/review/path handoff, message actions, Brief/file attachments, settled records and scroll-follow/Latest. Waiting content scrolls independently of the composer; browser-reviewed desktop, split, 800 px and 420 px. [Page evidence](../../docs/web-chat-page.md).
  - [x] Stop records a request awaiting host acknowledgment. Failed-run messages request queued retry. Chat-only rewind validates transcript/run state, preserves draft/files, clears stale debriefs and supports undo; code restore remains explicitly unavailable without host support. Approval decisions reject changed/resolved commands and stopped/stopping runs.
  - [ ] Complete real streaming/host delivery and permission enforcement, stop/retry receipts, code/checkpoint rollback, cross-device conflicts and exhaustive native/device acceptance. No deployment performed.
- [ ] [W602 — chat composer](W602-chat-composer.dc.html) — whole-page local pass, production acceptance open
  - [x] Prototype growing composer, file previews, caret-aware Brief/path/command pickers, stable reference ranges, model/access/effort menus and agent lock. Text/references/queued-edit identity restore together; files retain shared durable draft handling. Browser-verified reference reload, queue edit/reload/steer, cancellation/undo, file-only sends and mobile waiting flow.
  - [x] Per-chat ordinary send serialization, captured draft/file revalidation, explicit message attachment IDs and one durable acceptance batch. Queued edits retain message identity and existing files; cancellation undo rejects later changes. 138 tests, build/TypeScript and lint pass. [Page evidence](../../docs/web-chat-page.md).
  - [ ] Complete authenticated queue consumption/receipts, crash-safe delivery deduplication, host file previews, provider capability discovery, actual dictation/native input and cross-device/reconnect acceptance.
- [ ] [W701 — chats](W701-chats.dc.html) — whole-page local pass, production acceptance open
  - [x] Ported prototype sidebar, source rows/glyphs, needs-you/on-it/lately grouping, scopes, actual transcript search/excerpts/counts, empty/sync-error states and saved sidebar visibility. Queued chats stay in on-it; unread debriefs remain unread until opened.
  - [x] Added one roving row tab stop, displayed-order arrows/Home/End, slash/search Escape/focus flow, modifier navigation and keyboard menus. Rename, archive/restore/undo use actual records; missing settings create with the user_id key. Scoped stop-all rechecks current records and requests host acknowledgment without fabricating stopped state.
  - [x] Browser-reviewed 1920 px, split desktop, 800 px and 420 px; verified search, scope reset, keyboard menus, rename, archive/reload/restore/undo, pending stops and hidden-list reload. 144 tests, build/TypeScript and lint pass. [Page evidence](../../docs/web-chats-index-page.md).
  - [ ] Finish authenticated permanent cleanup, actual worktree/Git review/lifecycle, host stop/status acknowledgments, server-wide paginated message search, cross-device preference conflicts and exhaustive native device/reconnect acceptance. Unavailable delete/worktree actions have explicit disabled reasons. No deployment performed.
- [ ] [W702 — new chat](W702-new-chat.dc.html)
- [ ] [W801 — desk](W801-desk.dc.html)
- [ ] [W802 — look](W802-look.dc.html)
- [ ] [W803 — pairing](W803-pairing.dc.html)
- [ ] [W901 — settings](W901-settings.dc.html)
- [ ] [W902 — sections](W902-sections.dc.html)
- [ ] [W903 — new settings](W903-new-settings.dc.html)
- [ ] [W904 — branches](W904-branches.dc.html)
- [ ] [W905 — more settings](W905-more-settings.dc.html)
- [ ] [W1001 — search](W1001-search.dc.html)
- [ ] [W1002 — filters](W1002-filters.dc.html)
- [ ] [W1003 — more search](W1003-more-search.dc.html)
- [ ] [W1101 — capture](W1101-capture.dc.html)
- [ ] [W1103 — extension](W1103-extension.dc.html)
- [ ] [W1201 — menus](W1201-menus.dc.html)
- [ ] [W1202 — menus in place](W1202-menus-in-place.dc.html)

W00 is the catalog. W1102 is retired; neither is an implementation checkbox.

## Foundations and navigation

References: [W001](W001-rail.dc.html), [prototype](prototype/W001-rail.html); [W002](W002-palette.dc.html), [prototype](prototype/W002-palette.html); [W004](W004-overlays.dc.html), [prototype](prototype/W004-overlays.html).

- [ ] Implement shared web tokens, exact SVG glyphs, Geist/Geist Mono typography, colors, geometry, focus/pressed states, and reduced motion. Keep modules under 300 lines.
- [ ] Implement 68 px narrow and 232 px expanded rail; narrow only at 600–1023 px; bottom islands below 600 px. Persist desktop width; Ctrl+B and the mark toggle it at 1024 px and above.
- [ ] Implement rail destinations, contextual new action, sort cycle, pins, counts/dots, selected indicators, running/waiting/offline desk signals, hover/focus names, and repeat-destination scroll-to-top.
- [ ] Implement Ctrl+K palette with recents, grouped highlighted results, project matches, dollar commands, no-match capture, keyboard selection, open/beside, and full-search handoff.
- [ ] Implement one overlay stack for menus, answer dialogs, destructive confirmation, toasts and action-specific undo; retain keep as initial destructive-confirm focus and return focus on close.
- [ ] Preserve reviewed 12 px brand hover/pressed corners, source animation timings and separate system/full/reduced review behavior; production defaults follow accessibility preferences.

## Panes, tabs, and figures

References: [W003](W003-panes.dc.html), [prototype](prototype/W003-panes.html).

- [ ] Implement one/two panes at the specified widths and third preview at 1440 px and above; keep the narrow-screen split restriction.
- [ ] Implement tab open/close/reopen, linked brief/chat tabs, running/needs-you markers, follow, swap, empty panes and last-tab split closure.
- [ ] Implement cross-pane tab drag, drop targets, divider pointer/keyboard resizing and snapping; persist ratios and restore named panes from URL.
- [ ] Preserve independent pane scroll and unsent drafts through follow/swap/reload. Connect beside/new-window routing to actual records and safe navigation history.
- [ ] Implement 260–440 px resizable figures, fixed resize edge, hide/reopen and scrolling contents. Preserve reviewed stacked status bar, two-column six-item legend, exact kind glyphs/proportional bars and desk status dots.

## Launch and authentication

References: [W101](W101-login.dc.html), [prototype](prototype/W101-login.html), [provider fixture](prototype/W101-provider.html).

- [ ] Implement source logo/corner/wordmark entry, skip on interaction, signed-in short path, final lockup and reduced-motion alternative.
- [ ] Connect provider popup sign-in, blocked-popup same-tab fallback, failure/retry/cancel, pending destination restoration and last-used method.
- [ ] Implement email sign-in/create, validation, wrong-password/loading states, show password, reset and actual legal destinations. Do not persist raw passwords.
- [ ] Implement phone approval code/QR, matching code, expiry, renewal, rejection and single-use session approval; replace nonfunctional QR fixture with real pairing data.
- [ ] Restore session on startup and return to intended capture/page, preserving drafts across sign-in and offline transitions.

## Dump, filing, and lately

References: [W201](W201-dump-field.dc.html), [W202](W202-file-it.dc.html), [W203](W203-lately.dc.html), [combined prototype](prototype/W201-dump-field.html).

- [ ] Implement thought/raw modes, per-line filing, notes, Enter/Ctrl+Enter/Shift+Enter behavior, draft restoration, selected-text markdown and pasted-list split/keep.
- [ ] Preserve reviewed continuous note stems and rounded elbows, including empty/wrapped rows; keep solid border on to-brief pill.
- [ ] Implement image picker/paste/drop, Blob persistence, free/fixed crop, rotation, frame/corner drag, keyboard adjustment and actual saved crop coordinates.
- [ ] Implement shelf switching and search, every-shelf separator, empty shelf, shelf editing, project multi-pick and kind guessing/manual override with exact pill marks and keyboard behavior.
- [ ] Implement idempotent filing, durable offline outbox, retry/error states, newest-first lately, twenty-entry history view, selection/range actions, menus and undo.
- [ ] Connect open/beside/agent routes and pin drag filing to shared capture records; synchronize across tabs without losing active drafts or creating duplicate briefs.

## Shelves, projects, and folders

References: [W301](W301-shelf.dc.html), [prototype](prototype/W301-shelf.html); [W302](W302-project.dc.html), [W303](W303-board.dc.html), [combined prototype](prototype/W302-project.html); [W304](W304-folder-options.dc.html), [prototype](prototype/W304-folder-options.html).

- [ ] Implement fitted project grid, source art/mosaics, counts, pinned/grouped/fresh states, ordering, creation/editing and crop persistence.
- [ ] Implement inline folder opening with neutral loop around actual cells and empty folder art, folder page/breadcrumb and project movement between shelf/folder.
- [ ] Implement project live activity and repo metadata, inline dump, compact header, list/board/grouping modes, filters, fold memory and finished sections.
- [ ] Implement selection and action bar, state/kind/project changes, source order, keyboard shortcuts, pointer reorder and navigation with query/scroll restoration.
- [ ] Implement W304 folder options and settings boundaries without dropping projects when ungrouping or briefs when deleting a project. Require appropriate confirmation and undo.

## Inbox, filing, and answering

References: [W401](W401-inbox.dc.html), [W402](W402-filing.dc.html), [W403](W403-answering.dc.html), [combined prototype](prototype/W401-inbox.html).

- [ ] Implement needs-you/to-brief sections, counts, sorting, source metadata, empty/stale/offline states and live arrival/removal.
- [ ] Implement project suggestions, explicit filing, one/batch selection, keyboard focus, multi-project filing and source filing popover.
- [ ] Use shared question/approval records across inbox, brief, chat and notifications. Preserve choices, notes, note-only answers, multi-question progress and pending/answered/dismissed states.
- [ ] Implement wave-off confirmation, approval choices, stop/cancel behavior, retryable offline delivery, stable answer IDs, receipts and cross-surface updates.

## Brief and thread

References: [W501](W501-brief-top.dc.html), [W502](W502-brief-thread.dc.html), [combined prototype](prototype/W501-brief-top.html).

- [ ] Implement thought editing with history, state/kind/importance controls, project association, send-to-agent, archive/drop and missing-record states.
- [ ] Preserve thought, lines, notes, source metadata, related briefs, history, questions and debriefs through navigation, edits and live updates.
- [ ] Implement covers/paging/viewer/crop, link metadata, repo/doc paths, attachment/removal and recoverable detach. Removing a doc association must not delete its file.
- [ ] Implement append/edit/remove lines and line menus, source-linked search navigation/highlighting and context-aware open/beside/back destinations.
- [ ] Connect agent/chat/answer/debrief handoffs to shared records rather than fixture events.

## Chat, composer, and tools

References: [W601](W601-chat-thread.dc.html), [W602](W602-chat-composer.dc.html), [combined prototype](prototype/W601-chat-thread.html).

- [ ] Implement conversation streaming, steps/tool results, diff/code/command output, question and approval docks, stop/retry, checkpoints and restore variants.
- [ ] Implement source composer expansion, project/brief/file tokens and search, previews, attachments, dictation, model/effort/access selectors and agent lock after first send.
- [ ] Implement queued messages, steer/reply/remove and durable offline sends; deliver each accepted send once and preserve drafts through pane changes/reload.
- [ ] Connect real PC execution and filesystem/editor actions through authenticated host availability, trust, permissions and explicit approval scope. Never execute displayed prototype commands.
- [ ] Implement restore/edit/delete-from-turn distinction between chat-only changes and code rollback, with diff/checkpoint review, confirmation and retryable failure handling.
- [ ] Replace fixture tool results and usage with actual streaming events; retain full logs, source links and error propagation without exposing credentials.

## Chats and new chat

References: [W701](W701-chats.dc.html), [prototype](prototype/W701-chats.html); [W702](W702-new-chat.dc.html), [prototype](prototype/W702-new-chat.html).

- [ ] Implement grouped/searchable chats, running/needs-you/lately states, source ordering, archive/delete, rename and worktree status/actions.
- [ ] Implement new-chat project/folder selection, searchable agent/model selection, favorites, effort/access, brief attachments and first-message draft.
- [ ] Validate PC/folder availability and permissions, preserve launch context, and connect real first-send creation with stable IDs and pending/error recovery.
- [ ] Connect keep/review merge/remove worktree actions to actual Git state and review; prototype menus do not authorize real filesystem changes.

## Desk, look, and pairing

References: [W801](W801-desk.dc.html), [W802](W802-look.dc.html), [W803](W803-pairing.dc.html), [combined prototype](prototype/W801-desk.html).

- [ ] Implement selected-PC identity across desk, chat, new chat, settings and receipts; live online/offline/resource/slot/job metrics and expanded figures.
- [ ] Preserve reviewed amber waiting capsule/Open button, project pills/color marks, CPU glyph and slot bars, proportional usage bars, expanded figures and full-width dashed trust-folder button.
- [ ] Implement command tiles/arguments/output/history, local and queued actions, receipts/resume, trusted folders and availability checks; execution belongs to authenticated PC host.
- [ ] Implement typed/scanned pairing, expiry, single-use codes, retries, rename/switch/forget and no-PC states. Replace pairing artwork with working codes.
- [ ] Implement look/watch/control consent, available devices, connection errors, disconnect, keyboard/pointer routing and capability checks. Real remote access remains separate from local prototype simulation.

## Settings

References: [W901](W901-settings.dc.html), [W902](W902-sections.dc.html), [W903](W903-new-settings.dc.html), [W904](W904-branches.dc.html), [W905](W905-more-settings.dc.html), [combined prototype](prototype/W901-settings.html).

- [ ] Implement account/provider/password/session management, browser/PC setting scope, searchable settings navigation, project overrides and explicit save behavior.
- [ ] Implement dump/display/keyboard preferences, kind ordering, notification permissions/blocked states, quiet hours, digest configuration and routed notification destinations.
- [ ] Implement agent defaults, tokens, shown-once secrets, revocation, server-side token hashes and scoped access. Do not retain passwords or API keys in prototype-style local storage.
- [ ] Implement recipes/rules, fixed/custom keys, model/PC selection, provider account/limits, API-key validation and redacted exports.
- [ ] Preserve reviewed recipe controls, source chip/segment/tag shapes, exact edit glyphs, joined controls, preview copy and keyboard behavior.
- [ ] Implement branch naming/conflicts/commit style, project overrides, rule synchronization and complete per-file diff review before writing managed instruction blocks on PC.
- [ ] Implement devices/pairing, night-shift constraints, usage/account meters, update checks/receipts and offline pending changes. Replace inert setup lines/tokens with actual scoped flows.
- [ ] Retain browser-extension entry in settings; W1102's separate outside-capture UI is retired, so do not infer a requirement to restore its screens.

## Search and asking

References: [W1001](W1001-search.dc.html), [W1002](W1002-filters.dc.html), [W1003](W1003-more-search.dc.html), [combined prototype](prototype/W1001-search.html).

- [ ] Implement recents/scope/forgetting, quoted/excluded words, case-insensitive matching, highlighted lines, project hits, typo correction/literal retry and explicit empty/error states.
- [ ] Implement project/kind/state/time/content filters together, cross-filter counts, dates, typed filter tokens/Tab completion and editable chip Backspace behavior; restore filters from URL and preserve result order.
- [ ] Index actual thoughts, lines, chats, debriefs, docs and picture text with accurate grouped counts; replace drawn preset totals with totals from actual indexed records.
- [ ] Implement keyboard result navigation, expanded matching lines, selection/range actions, confirmation/undo and here/beside navigation with query/scroll restoration.
- [ ] Connect asking to configured provider/PC, including offline wait or permitted key alternative, pre-read estimates, evidence filtering, streaming/stop and failure/retry.
- [ ] Validate numbered citations against real evidence, open cited excerpts, link citation focus/hover, support copy/follow-up/keep-as-brief and stable saved-answer IDs. Replace fixed answer fixture.

## Quick capture and browser extension

References: [W1101](W1101-capture.dc.html), [prototype](prototype/W1101-capture.html); [W1103](W1103-extension.dc.html), [prototype](prototype/W1103-extension.html). [W1102](W1102-outside.dc.html) is retired, not an implementation source.

- [ ] Implement Shift+N quick dump over current page, field-safe paste handling, text/link/image capture, draft recovery and context/focus return; preserve 640 px modal/source geometry.
- [ ] Implement actual link metadata and image acquisition/crop, one-brief/one-each files, keyboard filing and native file drag zone/ghost/count/pin targets.
- [ ] Persist captures and attachment Blobs in durable local storage/outbox; file directly onto project pins without opening modal or losing its draft. Use stable IDs, ordered reconnect and deduplicated receipts with undo.
- [ ] Build Chrome/Edge Manifest V3 action popup, selection/image context menus and browser command; preserve 400 px popup, guessed kind, manual project choice, field focus, Escape drafts and dropped/open/undo state.
- [ ] Implement extension sign-in through Brief, pending signed-out capture, durable offline queue, four-second completion and return to source page. Capture only selected title/address, quote or image; no unrelated tabs/history/page contents.
- [ ] Replace source picture references and static metadata with actual picked content; integrate browser shortcut customization, installation entry and explicit permissions. Do not implement scrapped W1102 UI or turn local simulation controls into product UI.

## Shared context menus and placement

References: [W1201](W1201-menus.dc.html), [W1202](W1202-menus-in-place.dc.html), [combined prototype](prototype/W1201-menus.html), [in-place entry](prototype/W1202-menus-in-place.html).

- [ ] Implement shared per-target menu definitions for briefs/to-brief/questions/search, projects/folders/chats, tabs/rail/pins, thoughts/lines/docs/pictures, messages/code/steps, command tiles/jobs and picked groups.
- [ ] Preserve exact source head/action order/glyphs/keys, disabled reasons in amber, destructive separation, 36 px rows, 16 px corners, 100 ms opening and one submenu level.
- [ ] Implement pointer right-click, row ellipsis, Shift+F10/menu key at focused target, arrow/Home/End/first-letter navigation, Enter activation, Escape one level at a time and focus return.
- [ ] Flip root and side pages before showing, overlap side page by 6 px, open keyboard menu 6 px below target, scroll oversized menus internally with sticky head, and preserve 2 px target ring/picked folded corners. Bind the ring to the actual target box, not source-board coordinates; message text must wrap without clipping.
- [ ] Implement picked-row group actions, Ctrl/Shift/X selection and unpicked-target reset. Preserve browser context menu in editable fields; custom menus must not replace spelling/paste.
- [ ] Connect state/kind/move/filing/worktree side pages and line/message restore choices to actual domain operations. Replace local action receipts, fixture edits and boundary events with real mutations/navigation.
- [ ] Implement target-specific clipboard/image save/crop, checkpoint/code rollback, tab/window lifecycle and command availability; no menu action should execute a PC command merely because fixture text names it.
- [ ] Confirm destructive actions and provide each action's permitted undo duration; preserve projects when ungrouping, briefs on project deletion, files on detach and code for chat-only edits.

## Acceptance and integration

- [ ] Replace prototype localStorage/IndexedDB/session bridges and boundary events with application state, durable database/outbox, real account APIs, host transport and cross-tab sync.
- [ ] Link routes, pane state, back/forward, focus, drafts, attachments, questions and selected PC across all reviewed surfaces. Verify direct/deep links and removed/stale records.
- [ ] Exercise offline/reconnect, duplicate delivery, reload/crash recovery, expired authentication/pairing, changed permissions, interrupted uploads/streams and idempotent receipts.
- [ ] Verify exact colors/glyphs/shapes/type/spacing/motion against sources and recorded review corrections; test 420/800/1024/1280/1440+ layouts, scrolling figures, wrapping pills and viewport-edge menus.
- [ ] Test keyboard-only navigation, native field context menus, screen-reader names/state/reasons, focus traps/return, zoom/text scaling, reduced motion and real pointer/touch drag cancellation.
- [ ] Run real Chrome/Edge extension, native file picker/clipboard/drag, provider popup fallback, notifications, pairing and remote-PC consent tests; prototype demonstrations are not integration evidence.
- [ ] Add meaningful domain, integration and end-to-end tests for data integrity, permissions, queue delivery, source navigation and destructive/undo behavior. Reconcile this checklist with existing production web work before marking items complete.
