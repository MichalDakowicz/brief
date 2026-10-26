# Project page pass — 26 October 2026

This pass covers the routed Project page as one unit: W302 list and W303 board. Implementation references are `design/web/prototype/W302-project.html`, its project row/board/drag/head modules, and the W303 redirect into that prototype. The board prototype was opened for visual comparison. No `.dc.html` implementation code was ported. Application records, durable outbox transactions, navigation and menus replace prototype fixtures and boundary events.

## Page changes

- Ported the 32 px board artwork/header, 280 px lanes, 40 px lane headings, card typography, scrollable lane bodies, folded 52 px lanes, disabled agent-owned targets and responsive header wrapping. The board uses the same saved project artwork as the list. Figures can open over the board and retain existing resize controls.
- Ported the six-pixel pointer threshold, inert floating ghost, insertion marker, selected-card group movement, edge scrolling and click suppression. List up-next rows reorder or move onto state headings/finished; board cards reorder within lanes or move across permitted state/kind lanes. Touch keeps browser scrolling/native behavior; it does not use the custom mouse/pen handler. Escape, pointer cancellation, window blur and unmount clean up the handler.
- Reorder and state/kind moves persist through the existing store/outbox and provide undo. Reordering preserves hidden records between visible slots. Captures with equal positions retain their displayed recency order rather than an unrelated ID sort. State moves validate project membership, archive status, permitted destinations and unanswered questions; they never launch an agent.
- Explicit state changes, including shared row state menus, acknowledge the latest unread debrief in the same transaction. Undo restores both brief fields and debrief status, so moving out of back actually changes the visible lane. Kind changes retain unread debrief status. Back rows now expose a working debrief link; kind-board cards show actual state.
- Added one roving row tab stop across the page, list navigation across section boundaries, Shift+arrow range selection, project copy handling, board horizontal navigation and Alt+arrow reorder/move. List and each board axis persist separate fold keys. Existing menu, answer, send, capture and beside-navigation actions remain connected to records.
- Added the compact sticky list header on scroll, filtered archive/finished counts, explicit empty/filter-no-match text, and consistent hiding of done/parked until finished opens in list groupings. Kind boards exclude finished records even after the list disclosure was opened. Row movement uses the prototype's 200 ms ease-out animation and checks reduced-motion preference.

## Browser review

Local design-preview records only; no production account writes.

| Review | Evidence |
| --- | --- |
| 1920 × 1080 list + figures | Inspected column, source header, grouped rows and full-height figures. [Screenshot](screenshots/project-list-1920.png). |
| 1920 × 1080 board | Inspected lane widths, header, cards and horizontal lane overflow. [Screenshot](screenshots/project-board-1920.png). |
| Split desktop | Inspected narrowed list, hidden figures and working debrief control. [Screenshot](screenshots/project-list-split.png). |
| 420 × 900 list + board | Inspected wrapping board controls, horizontal lane scrolling, list row geometry and bottom navigation. [List](screenshots/project-list-420.png), [board](screenshots/project-board-420.png). |
| Scrolling and finished | Inspected compact sticky header and expanded finished disclosure. [Screenshot](screenshots/project-list-compact.png). |
| Pointer interaction | Board state move, board in-lane reorder and list up-next reorder produced persisted record changes; Ctrl+Z restored membership/order. |
| Keyboard and persistence | Alt+Right changed a kind and undo restored it. Folded kind lane and grouping survived reload. After the tied-position repair, Alt+Up moved exactly the intended capture before the first row and undo restored the complete visible order. |
| Back state menu | Marked a back brief done: back count became zero, done count increased. Undo restored the unread debrief, original agent and back count. |
| Console | No error-level browser logs in the reviewed application session. |

101 web tests pass, including ten new Project regressions. Production build/TypeScript and web lint/extension checks pass. No deployment performed.

Full acceptance remains open for native touch/OS drag and interrupted gestures, real-device reduced-motion and per-frame animation parity, exhaustive menu/answer/capture states, and offline/reconnect/cross-device conflict recovery. The preview already contained previous local captures and dismissed questions; its row counts are actual preview records, not copied prototype totals. Screenshots record the reviewed states, including inherited artwork and saved folds.
