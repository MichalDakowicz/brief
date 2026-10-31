# Desktop implementation progress — 25 October 2026

This pass follows `design/web/IMPLEMENTATION-TASKS.md`. Desktop fullscreen is the
primary acceptance target: **1920 × 1080 (16:9)**. Smaller breakpoints remain a
later pass. Tests use the development-only `?preview=design` account and local
IndexedDB records. This establishes browser behavior, not backend or PC execution.

## Completed repairs and browser checks

| Design area | Changes and observed behavior |
| --- | --- |
| W001 rail | Correct destination routing from brief and folder pages; persisted 68/232 px rail; source destination glyphs; shelf pins and counts; actual selected-PC offline status; sort shared with inbox. |
| W002 palette | Grouped highlighted record matches, project results, remembered choices, no-match capture, full-search handoff and host-reported command review. Opened brief/chat/doc results in browser. |
| W003 panes | Validated cached state and URL restoration; three panes at desktop width; keyboard dividers; lossless collapse; closed-tab recovery; stable pane/tab IDs retain drafts and independent scroll. Verified three-pane reload and collapse. Manual URL preview is sandboxed; authenticated PC preview tunnel remains pending. |
| W004 overlays | Nested modal stack and safe initial confirmation focus; focus trap and return; real adjacent submenus with viewport clamping and edge flip; target ring. Verified keyboard Right, submenu Escape, root Escape, project focus restoration, and nested question confirmation. |
| W201–203 capture | Continuous note stems including blank rows; IME guard; project search and shelf choices; duplicate-submit guard. Verified draft reload, thought plus notes, filing, undo and resubmission. |
| W301–304 projects | Fitted folder cells, folder page/breadcrumb, scoped creation, preserved folder expansion, keyboard grid movement, append positions, ungroup confirmation. Verified folder creation context and reload. Artwork upload and original crop retention remain pending. |
| W302 figures | Resizable fixed edge, real six-state stack, two-column legend, proportional kind bars and PC/job dots. Browser keyboard width adjustment persists. Corrected missing “back” accessible label. |
| W303 board | Compact header removes list/capture spacing; states/kinds selectors; folded 54 px lane strips persist. Arrows cross lanes; Alt+Left/Right moves selected cards to allowed lanes and announces destination with undo. Agent-owned lanes reject state drops. Shared selection spans lanes with one toolbar, grouped row menus and batch shortcuts. Verified state move, undo, kind grouping, arrow navigation, cross-lane selection and folded-lane reload. |
| W401–403 answering | Shared selection spans waiting and date groups; browser range selection across dates picked all seven visible records with one toolbar. Shift+X works, and Ctrl+A no longer invokes the answer shortcut. Note-only answers and multi-question progression; nested wave-off cancellation restores draft. Answer removal survives reload in fresh fixture origin. |
| W501–502 brief | Thought editing refreshes from record; Escape cancels; editable/removable thread lines; source-linked search highlights. Verified edited line after reload and canceled thought preserving original. |
| W601–702 chat | Desktop list/composer geometry; durable text/file drafts; actual stored brief/doc/file choices and reported commands; attachment-only first sends; duplicate-submit guard. Browser double-click produced one queued message; draft and message survive reload. Host delivery and checkpoints remain pending. |
| W801 desk | Configured command review queues shared records; selected-PC settings identity; trust-folder affordance; disconnected screen state uses accurate copy. No execution claim without host receipts. |
| W901 settings | Search includes control labels/help; no-match state; Escape cancels field edit; kind reordering validated; explicit motion preference respected. Desktop display-density search verified. |
| W1001 search | URL drives query/filter state; actual projects and code evidence included; close matches labeled; unknown-project groups retained; source thought/line highlighting and browser back restoration verified. |

## Durable send acceptance

`saveWithFiles` validates the complete batch, persists all blobs, then accepts
parent records and attachment metadata in one local transaction. Network upload
is queued afterward. Blob failure therefore cannot accept a parent and leave its
unchanged draft ready for duplicate submission. Capture, new chat and chat replies
share this boundary. Tests cover write order, blob failure, and invalid parents.
This does not establish exactly-once execution by a remote host.

## Verification

- Production web build, TypeScript, web lint and extension source checks pass.
- 53 web regression tests and 45 repository tests pass.
- Browser checks above run on the actual local Vite app, primarily at 1920 × 1080.
- Screenshot: [fullscreen board](screenshots/desktop-board.jpg).
- No deployment, schema migration or desktop-host implementation in this pass.

## Remaining work

Composite checklist items stay unchecked until every acceptance condition passes.
Next browser-only areas include original-preserving crop/gallery, complete
remaining context-menu matrix, chat queue editing and
launch validation, and settings behavior. Then verify smaller desktop widths and
responsive layouts after fullscreen acceptance.

Provider login/session round trips, inverse browser QR approval, real PC commands,
filesystem/trust, streaming receipts, code rollback, remote control, secrets,
closed-app push, extension installation and PWA lifecycle still require separate
integration acceptance. Existing artwork and queued fixture records are not proof
of those capabilities.

## 26 October primary release

The W201–203, W301, W302 and W501–502 desktop pass and Firebase release are recorded in [primary desktop release](web-priority-release.md). This supersedes the earlier test counts and no-deployment statement for the current release; remaining integration requirements stay open.
