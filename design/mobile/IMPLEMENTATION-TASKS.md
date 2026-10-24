# Mobile implementation tasks

All mobile component designs now have prototypes. Combined prototypes cover the source boards listed below. R00 is the source catalog, not an additional product screen. This list records implementation work; checked prototypes do not imply production features are implemented.

Implementation resumed 24 October 2026 with R01–R03 lifecycle fixes and the
user-requested R112 crash-prompt correction. Verified changes and remaining
acceptance: [lifecycle verification](../../docs_dev/mobile-foundation-lifecycle/verification.md).
Whole-board checkboxes below remain open until their complete criteria pass.

## Foundations and navigation

References: [R01](R01-nav-islands.dc.html), [prototype](prototype/R01-nav-islands.html); [R02](R02-undo-toast.dc.html), [prototype](prototype/R02-undo-toast.html); [R03](R03-confirm.dc.html), [prototype](prototype/R03-confirm.html).

- [ ] Implement shared mobile tokens, exact SVG glyphs, typography, colors, geometry, safe areas, compact/large text, and reduced motion.
- [ ] Implement island navigation, pressed/selected states, hold-name bubbles, and back behavior across pushed screens.
- [ ] Implement toast lifecycle and action-specific undo; preserve recoverable data for each allowed undo window.
- [ ] Implement destructive confirmation with keep as initial focus, correct consequences, keyboard dismissal, and focus return.

## Launch and authentication

References: [R11](R11-launch.dc.html), [prototype](prototype/R11-launch.html); [R12](R12-signin-phone.dc.html), [R13](R13-email-phone.dc.html), [combined prototype](prototype/R12-signin-phone.html).

- [ ] Handle cold/warm launch, notification and shared-in entry, session restoration, offline startup, and destination restoration.
- [ ] Implement provider and email sign-in states, validation, failures, loading, and pending-capture recovery.
- [x] Preserve review note identifying launch fixtures with no animation, including notification/shared-in cases.

  Review note preserved in [entry verification](../../docs_dev/mobile-entry-routing/verification.md#reviewed-launch-fixture-note).
  Durable destination routing and native link/share checks landed in the 24 October
  continuation; full auth/notification acceptance remains open.

## Dump, filing, and lately

References: [R21](R21-dump-field.dc.html), [R22](R22-file-it.dc.html), [R23](R23-lately.dc.html), [combined prototype](prototype/R21-dump-field.html).

- [ ] Implement thought/raw modes, editable text, line handling, kind guessing/manual override, and persisted drafts.
- [ ] Keep project and kind pills wrapping onto subsequent lines. Support shelf switching, multiple projects, ordering, groups, and pinned projects.
- [ ] Implement picture acquisition, accurate crop coordinates, rotation both directions, crop persistence, removal, and draft recovery. Keep B/I out of photo toolbar; markdown belongs to text selection.
- [ ] File idempotently into selected projects or to brief; support offline queue, reconnect, errors, undo, and recent history.
- [ ] Apply phone dump preferences without overwriting active drafts.

  Draft ordering, active-input preservation and same-session retry continuation:
  [capture recovery verification](../../docs_dev/mobile-capture-recovery/verification.md).
  Complete cross-process submission and project/quick-capture device acceptance remain open.

## Projects and brief lists

References: [R31](R31-projects.dc.html), [prototype](prototype/R31-projects.html); [R32](R32-project.dc.html), [R33](R33-briefs.dc.html), [combined prototype](prototype/R32-project.html).

- [ ] Implement shelves, folder groups, project metadata, artwork/crops, pinning, creation, rename, movement, and deletion while preserving briefs.
- [x] Animate folder opening/closing: front drop, sheets lifting and flying into cells 70 ms apart, following-tile movement, neutral loop drawing, reversible taps and reduced motion. [Verification](../../docs_dev/mobile-folder-motion/verification.md).
- [x] Separate project appearance controls into mobile sheets while preserving W301 custom colours, saved swatches, monochrome SVG import and cropped image import. [Batch verification](../../docs_dev/mobile-project-flow/verification.md).
- [ ] Implement project activity, inline dump, compact header, list/board alternatives, grouping, filters, folds, and finished sections.
- [ ] Implement multi-select hold bar and send/state/move/copy/drop actions. Phone preserves order; drag reorder remains web/desktop only.
- [ ] Connect project and global search entry points, scoped queries, navigation context, and scroll restoration.

  R31–R33 batch now covers staged project editing/creation, artwork, inline capture
  tools, filter wrapping/archive state, finished subgroups, fixed held toolbar and
  project-scoped search. Device/browser evidence and remaining acceptance live in
  [project flow verification](../../docs_dev/mobile-project-flow/verification.md).

## Inbox, filing, and answers

References: [R41](R41-inbox.dc.html), [R42](R42-filing.dc.html), [R43](R43-answers.dc.html), [combined prototype](prototype/R41-inbox.html), [shared answer component](prototype/answer-sheet.js).

- [ ] Implement needs-you and unfiled sections, source metadata, sorting, stale/empty/offline states, filing suggestions, and batch filing.
- [ ] Use one answer model across inbox, brief, chat, notifications, and widget deep links. Preserve all choices, notes, pending/answered/dismissed records, and multi-question progress.
- [ ] Support note-only answers, send counts, wave-off confirmation, retryable/offline delivery, deduplication, and live cross-screen updates.

## Brief and thread

References: [R51](R51-brief-top.dc.html), [R52](R52-brief-thread.dc.html), [combined prototype](prototype/R51-brief-top.html).

- [ ] Implement compact state/kind/importance controls; keep three property pills fitting together. Use reviewed “to agent” action label.
- [ ] Preserve complete thought, lines, docs, history, related briefs, questions, debriefs, and source metadata through navigation and edits.
- [ ] Implement picture covers, paging/viewer/crop, link cards, append-only lines, edited-thought history, doc paths, and recoverable detach/removal.
- [ ] Implement send/chat/debrief states, archive/drop, missing records, and source-specific back destinations.

## Chat, composer, and tools

References: [R61](R61-chat.dc.html), [R62](R62-composer.dc.html), [R63](R63-mcp.dc.html), [combined prototype](prototype/R61-chat.html).

- [ ] Implement conversation streaming, approval/question docks, tool results, steps, command output, stop/retry, checkpoints, and restore variants.
- [ ] Implement composer tokens, file/brief search and previews, project switching, attachments, voice draft, effort/access/model selection, and agent lock after first send.
- [ ] Implement reviewed queue behind composer: timestamp/title, steer/reply, remove, more; offline sends persist and deliver once.
- [ ] Preserve exact folded-corner brief glyph in brief search and correct tool/result semantics.
- [ ] Connect real PC execution, approval scope, filesystem access, checkpoint/code restoration, usage, and error propagation. Prototype actions are simulations.

## Chats and new chat

References: [R71](R71-chats.dc.html), [prototype](prototype/R71-chats.html); [R72](R72-new-chat.dc.html), [prototype](prototype/R72-new-chat.html), [web reference](../web/W702-new-chat.dc.html).

- [ ] Implement chats grouping/search/filtering, running/needs-you/lately states, worktrees, offline PC metadata, and night-shift navigation.
- [ ] Follow reviewed web-like new-chat composition: separate project/folder pickers, searchable agent/model selector, favorites, effort, and brief attachments.
- [ ] Start input at one line and expand with text. Validate selected PC/folder and preserve launch context and pending first sends.

## Desk and pairing

References: [R81](R81-desk.dc.html), [R82](R82-pairing.dc.html), [combined prototype](prototype/R81-desk.html).

- [ ] Implement selected-PC identity across desk, new chat, running chats, settings, and receipts.
- [ ] Implement jobs, resource/slot metrics, offline pending actions, resume, receipts, folders/trust, command safety, and device state.
- [ ] Implement pairing scanner/typed code, expiry, single-use checks, retries, switching/rename/forget, and empty-PC state.
- [ ] Implement same-network screen watch/control with fresh consent, orientation, keyboard/trackpad, and phone mirror/build-install integration.

## Settings

References: [R91](R91-settings.dc.html), [R92](R92-on-phone.dc.html), [R93](R93-agents-pc.dc.html), [combined prototype](prototype/R91-settings.html).

- [ ] Implement account/password/provider flows; phone dump/display preferences; notification permissions, routing, quiet hours, nudges, and lock-screen behavior.
- [ ] Implement agent defaults, setup line, token mint/revoke, shown-once raw token, server-side hash storage, and access enforcement.
- [ ] Implement recipes and rules with bidirectional PC sync, pending offline changes, managed instruction-file blocks, and complete per-file diff review before writes.
- [ ] Preserve recipe controls: agent pills, joined access segment, compact rectangular load/after tags, dashed add controls, lime prompt placeholders, and exact edit glyph.
- [ ] Implement fixed/custom keys, project commands, devices, night-shift constraints, usage meters, accounts/limits, and plan-out continuation within same agent.
- [ ] Preserve version row’s separate 30px check/update pill, exact download glyph/colors, checking progress, and update receipt behavior.

## Search and asking

References: [R101](R101-search.dc.html), [R102](R102-search-filters.dc.html), [combined prototype](prototype/R101-search.html).

- [ ] Implement recents, case-insensitive thought/line matches, highlighted found lines, project-name hits, scoped search, clear/cancel, selection, and preserved query/scroll on return.
- [ ] Implement where/kind/state/date/read filters, settled exclusion, typed suggestions, explicit typo fallback/exact retry, and persistent order. Reset filters when leaving search.
- [ ] Index chats, debriefs, docs, and picture text with explicit result types, grouped match counts, source navigation, and empty/error states.
- [ ] Connect asking to configured AI provider; estimate tokens before reading filtered evidence, support stop, stream answer, validate citations, follow-up, copy, and keep-as-brief. Prototype answer is fixed demonstration content.

## External capture

References: [R111](R111-share.dc.html), [prototype](prototype/R111-share.html); [R112](R112-crash.dc.html), [prototype](prototype/R112-crash.html); [R113](R113-widget.dc.html), [prototype](prototype/R113-widget.html).

- [ ] Implement native share receiver for text/pictures, link extraction, original-word preservation, kind guess, manual project selection, picture paging, and chat handoff.
- [ ] Persist up to ten pending shares; use stable filing/chat IDs and receipts to prevent duplication across retries/restarts. Preserve uncertain/signed-out captures, offline sync, source-app return, and undo.
- [ ] Capture dev/release crash signatures/counts locally; defer until next start, show selectable evidence, and file once with screenshot, stack.txt, and app.log. Replace synthetic log and screenshot placeholder with actual captured evidence.

  User override, 24 October 2026: later/back dismisses the same crash occurrence
  durably instead of asking again each start. New occurrences may prompt again;
  older installation/build records must not claim a fresh crash.
- [ ] Build native Android AppWidgetProvider and TileService outside Expo, along with widget pin/add-tile requests and deep-link contracts.
- [ ] Implement small/medium widgets, needs-you/to-brief counts, signed-out/stale snapshots, quick dump over source app, keyboard, drop/undo, answer-sheet deep link, and tile long-press to focused dump.

## Shared hold menus and rules

References: [R121](R121-hold-menu.dc.html), [R122](R122-menus.dc.html), [combined prototype](prototype/R121-hold-menu.html), [source menu templates](prototype/hold-menu-data.js).

- [ ] Implement shared menu with exact target head, most-used-first action order, at most eight actions, one submenu level, and visible more-button alternative.
- [ ] Implement 400ms lift, ring/tick, slide-to-action release, sheet motion, large text, focus trap/return, disabled reasons, and reduced motion.
- [ ] Integrate project/folder/line/doc/picture/chat/message/code/command menus into their production screens. Route PC actions through actual availability and permission checks.
- [ ] Implement destructive confirmation and permitted undo; preserve projects when ungrouping, briefs when deleting projects, and code when editing chat only.
- [ ] Preserve distinct hold rules: brief lists multi-select; project chips pick several; text selects and exposes markdown/copy/more; icon/island holds show names; desk opens PC selection.
- [ ] Complete production picture view/crop/save, source-linked diff review, command history, message restore, repo editing, and OS clipboard operations. Menu prototype includes local demonstrations and handoffs, not real PC/file mutations.

## Acceptance and integration

- [ ] Replace prototype localStorage/sessionStorage bridges with application state, durable local database/outbox, server APIs, and real account/PC sync.
- [ ] Exercise offline/reconnect, repeated taps, app termination/restart, expired pairing, changed permissions, stale/removed data, and idempotent receipts.
- [ ] Verify text scaling, wrapping pills, keyboard/safe-area behavior, screen-reader labels, focus/selection, touch and gesture cancellation, reduced motion, and exact icons against source boards.
- [ ] Run device tests for native share, widget/tile pinning, deep links, notifications, crash recovery, screenshots, attachments, and PC consent/remote actions.
