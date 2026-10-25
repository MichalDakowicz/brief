# Web implementation tasks

All active web component boards now have prototypes. Combined prototypes cover the sources below. W00 is the catalog, not another product screen. W1102 outside-capture UI is scrapped by user decision; its retirement note is in the head of W1103 source and prototype. Do not implement W1102's retired UI. This list records production work; completed prototypes do not imply production features are implemented or accepted.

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
