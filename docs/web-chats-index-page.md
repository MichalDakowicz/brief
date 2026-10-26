# Chats index — W701

26 October 2026 local whole-page pass. Implementation references: `design/web/prototype/W701-chats.html`, `chats-list.js`, `chats-layout.css`, `chats-rows.css` and `chats-dialogs.js`. Prototype code supplied layout and interaction behavior; `.dc.html` boards were not ported. No deployment performed.

## Page implementation

The index opens the prototype-style new-chat landing area beside a 288 px sidebar. The sidebar becomes 248 px in compact desktop panes and fills narrow index panes; opening a chat uses its existing routed thread. Direct chat routes retain the previous W601–602 page layout. New Chat W702 still needs its own page acceptance pass.

Needs-you, on-it and lately sections use actual records and counts. Queued runs belong with on-it. Rows use prototype glyphs, typography, hover actions, amber waiting state, unread debrief indicator and project/agent/run metadata. Offline runs and pending stop requests show their actual recorded condition; opening the index does not mark debriefs read. Missing chats retain the existing missing-record view.

Project and agent scopes intersect with title, metadata and actual transcript search. Search shows real matching excerpts and message counts, ignores cancelled/unsent queued messages, and keeps recent ordering without fixture substitutions. Empty search, empty archive and no-chat states have explicit copy. Filter reset clears all three filters. Sync errors expose saved records and retry.

Rows have one roving tab stop. Arrows traverse displayed section order; Home/End select edge rows without intercepting native search-field caret keys. Search arrows focus results, Enter opens the first result and Escape closes search with focus return. Slash opens search in the focused pane. Enter/Space open rows, modifiers open beside or in another tab, A opens a waiting chat, and Shift+F10/Menu opens its menu. The application shell retains its global N/new-chat shortcut. Sidebar hiding persists per account/browser and restores focus to its show control; hidden content is inert. Mobile hidden-list header spacing keeps the show control clear of the title.

Menus support open, open beside, rename, copy link, request stop, archive and restore. Archive membership is stored in existing account preferences through the durable outbox, preserving unrelated preferences and all chat/message/file records. Missing settings are created with the correct `user_id` key. Active chats cannot be archived. Restore/archive offers undo against current records; no message or filesystem deletion occurs. Shared menu target rings now surround the chat row.

Stop-all applies only to currently displayed scoped runs without an existing stop request. Confirmation starts on Keep; current records are rechecked after confirmation. Accepted requests set `stop_requested_at` through the shared chat plan and retain running/queued state until host acknowledgment. This repairs the previous index behavior that immediately marked runs stopped.

Permanent deletion and worktree actions are disabled with explicit server-cleanup/host-integration reasons. No worktree identity, branch, diff or merge result is fabricated from prototype fixtures.

## Verification

- Reviewed 1920 × 1080, split desktop, 800 × 1000 and 420 × 900. At 420 px, document width equals viewport width and only one row has tabindex 0. Compact/split index panes show the usable list; the selected chat opens in the actual adjacent pane on desktop and a tab below the split breakpoint.
- Searched for actual tool output (“Expected one refresh”), observed one matching chat and one message, then checked no-match copy. Project scope to Solar produced no matches; clearing filters restored real rows.
- Verified search Down enters needs-you first, then advances to on-it in displayed order; Shift+F10 opens the actual row menu. Verified open beside into a desktop split pane.
- Archived an ended chat, observed count/row removal, reloaded and found it in archive. Restored it, then undid restoration and observed archive membership return. Renamed the archived chat and restored it again. Browser review exposed missing settings on first archive; repaired and added a regression.
- Confirmed stop-all starts on Keep. Requested a stop in the development-only fixture and observed both runs remaining in on-it with pending host acknowledgment. No host execution occurred.
- Hid the sidebar, reloaded and verified the show button restored the list. Fixed and visually rechecked the narrow header overlap.
- 144 web tests pass, including six new index regressions for grouping, real message search/excerpts/counts, scope intersections/order, archive filtering, honest status and archive mutation integrity/missing-settings handling. Production build/TypeScript, lint and diff whitespace checks pass.

Development-only review used `preview=design&fixture=chat`. Hot reload while hook/context modules changed produced transient React errors; a final fresh tab loaded both the index and adjacent chat with no console errors.

## Evidence

- [1920 px index](screenshots/chats-index-1920.png)
- [Split index and actual chat](screenshots/chats-index-split.png)
- [800 px compact index](screenshots/chats-index-800.png)
- [420 px index](screenshots/chats-index-420.png)
- [420 px no-match state](screenshots/chats-index-empty-420.png)

## Remaining production acceptance

W701 remains unchecked for full production acceptance. Permanent chat/message/attachment cleanup, authenticated worktree/Git review and lifecycle actions, live host status and stop acknowledgments remain integration work. Archive preferences use the existing whole-preferences update protocol; simultaneous cross-device settings edits still need server conflict protection. Search covers locally loaded transcripts, not a paginated server-wide message index. Native touch, device motion/zoom, exhaustive stale-target and reconnect acceptance remain open. No database schema or executor changes were made.

Next routed page: New Chat W702.
