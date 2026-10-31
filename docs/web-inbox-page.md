# Inbox page pass — 26 October 2026

This pass covers W401 Inbox, W402 filing and W403 answering together. Code references are the combined `design/web/prototype/W401-inbox.html` and its inbox list/filing/drag/answer CSS and JavaScript, including `answer-sheet.js`. The prototype was opened for visual comparison. No `.dc.html` implementation code or simulation controls were ported.

## Page changes

- Ported the 640 px column, header/count/sort pill, needs-you/to-brief sections, date/type headings, row geometry, filing pills, hover controls, picked folds and empty state. Rows and counts come from actual store records. Multiple questions count once in the Inbox brief list; the rail continues to count individual pending questions and approvals. Awaiting approvals appear with a Review handoff to the existing chat controls.
- Fixed by-type sorting to group by kind in configured order. Date sorting uses local calendar boundaries, calendar yesterday and year-aware labels. Needs-you remains above unfiled rows. Archived and missing records are excluded. Dates refresh across midnight.
- Added page-wide roving row focus, cross-section arrow/Home/End navigation, Shift+arrow ranges, selection toolbar, F filing, S sort cycling, native copy handling and target-specific context actions. Sorting retains the focused brief. Async removal repairs focus when the original return target disappears.
- Ported the six-pixel pointer threshold, inert ghost, selected-row count and project-pin target feedback. Mouse/pen drops file eligible briefs through the durable store and provide undo. Awaiting questions remain waiting when a mixed selection is filed; native touch scrolling is retained.
- Replaced the generic filing modal with the 340 px anchored popover. Search, shelf/every-shelf choice, arrow/Enter choice, modifier-click multi-project selection and Ctrl+Enter batch filing use real records. No-match/new-project creation requires a second Enter/click; Escape backs out of creation before closing the popover. Creation plus filing uses one transaction, preserves pinned project order and provides undo. Stale briefs, archived briefs, removed projects, removed shelves and duplicate names are rejected before changes are queued. Existing notes/docs/questions/attachment references remain handled by the shared multi-project filing plan.
- Ported the 560 px answer sheet with numbered multi-picks, note-only answers, visible paging, bracket navigation, option-to-note Tab flow, dynamic send labels and an expanding note field. Stable question IDs retain drafts across closing, reload and question changes. Answers validate live question/parent state and current choices; repeated local send events are guarded. Settling a question uses the existing durable outbox and shared question record. It does not claim that an agent resumed or that host delivery completed.
- Wave-off uses the shared nested confirmation with Keep initially focused. Escape returns focus to Wave off without changing the question. Answering advances to the next pending question; the brief stays blocked until the last pending question settles. Shared overlay initial-focus behavior was repaired so returning from a nested confirmation preserves its trigger.
- Added isolated development-only Inbox and empty-state fixtures. Their URL context survives pane navigation; production builds retain normal authentication. Fixture records exercise the actual application store/outbox, not prototype boundary events.

## Browser review

Only isolated local design-preview records were changed. `127.0.0.1` and `localhost` provided independent fixture storage for desktop/action and fresh mobile review. No production account writes or host commands were performed.

| Review | Evidence |
| --- | --- |
| 1920 × 1080 Inbox | Inspected geometry, needs-you records, approval handoff, date groups and filing controls. [Screenshot](screenshots/inbox-page-1920.png). |
| Filing popover | Inspected source chips and multi-project selection; saved to two projects and undo restored the original brief and both project counts. [Screenshot](screenshots/inbox-filing-1920.png). |
| Project creation | Verified no-match → creation confirmation → Escape back; confirmed creation/file and undo restored the brief and removed the new project. |
| Answers | Selected two answers plus a note, moved between two questions and verified the draft restored after close/reload. Sent the first question and observed the next remain pending. [Screenshot](screenshots/inbox-answer-1920.png). |
| Wave off | Keep received initial confirmation focus; Escape returned to Wave off. Confirming the final question removed that brief from needs-you and updated counts. |
| Note-only answer | Submitted a free-text answer on mobile; the formerly blocked unfiled brief moved into to-brief. A fresh mobile draft also verified the expanded note remained readable. [Screenshot](screenshots/inbox-answer-420.png). |
| Pointer pin filing | Actual pointer drop onto a project rail pin removed one unfiled row, increased project count and provided working undo. |
| Keyboard/selection | Shift+Down crossed needs-you and date sections, selecting three rows with one roving row tab stop. F retained unanswered briefs and opened filing for the eligible brief. S cycled chronological/type groups and retained focus. |
| Destructive action | Delete opened with Keep focus. Confirming removed the brief; immediate Ctrl+Z restored it. |
| Split desktop | Reviewed narrowed Inbox beside the actual chat approval controls; no allow/deny action was taken. [Screenshot](screenshots/inbox-page-split.png). |
| 420 × 900 | Reviewed wrapping questions, bottom navigation, readable answer notes and viewport-clamped filing. [Page](screenshots/inbox-page-420.png), [filing](screenshots/inbox-filing-420.png). |
| Empty | Verified zero Inbox count and source clear-state copy. [Screenshot](screenshots/inbox-empty-1920.png). |
| Console | Reviewed application session returned no error-level logs. |

114 web tests pass, including thirteen new Inbox regressions for grouping/counts/calendar boundaries, filing eligibility/stale targets, atomic make-and-file/undo, answer validation and multi-question blocked state. Production build/TypeScript and web lint/extension checks pass. New or changed page modules remain under 300 lines. No deployment performed.

Full production acceptance remains open for native OS/touch drag cancellation, every device/keyboard/zoom and reduced-motion variant, complete source acquisition metadata, multi-tab/cross-device conflicts, durable answer delivery receipts and authenticated PC/provider permission/retry integration. The page uses available record metadata rather than invented prototype source labels. Draft storage remains the existing browser-local mechanism; this pass does not claim crash-safe exactly-once answer delivery.
