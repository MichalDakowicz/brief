# Primary desktop release — 26 October 2026

Target: Firebase Hosting `debriefit` (https://debriefit.web.app). Primary browser viewport: **1920 × 1080 (16:9)**. This release prioritizes W301, W201–203, W302 and W501–502. It does not complete every acceptance item in IMPLEMENTATION-TASKS.md.

## Shipped

| Source | Concrete changes |
| --- | --- |
| W301 shelf | Source grid geometry, folder artwork and wrapped expansion outlines, source icon sprite, pin/count badges, menus, project editor, custom colour picker, uploaded SVG/picture artwork and recrop, creation after pins, arrival corner. Rail pins remain indented and 36 px high. |
| W201 dump | Source 600 px field, notes tree, raw bullets, matching hint/drop controls and picture thumbnails. Enter drops a thought; Shift+Enter adds a note; raw Enter adds a line and Ctrl+Enter drops the batch. |
| W202 filing | Source project/kind pills, shelf selection/stepping, guessed kind, multi-project filing via modifier click, unfiled destination. |
| W203 lately | Source 340 px column, row typography/glyphs, hover actions, selection and compact batch toolbar. |
| W302 project | Source 640 px main column, project header, activity pill, collapsed capture prompt, grouping/filter controls, list rows, folds, full-height figures column. Inline capture saves to the current project and collapses after success. |
| W501 brief top | Source sticky header, 24 px thought, three property pills, source action circles/state strips, picture cover/paging/viewer/crop, original retained locally for recrop, undoable replacement/removal. |
| W502 thread | Source line geometry and hover actions, append/edit/remove/undo, waiting/answered/waved question display, inline link/repo-path attachment, compact related briefs and readable history from actual before/after records. |

Saves use the existing local outbox and authenticated sync boundary. No database migrations or desktop-host changes were deployed. Attachment metadata is accepted only after files are durable locally; crop replacement also waits for its original to be durable and returns attachment identities for undo.

## Browser evidence

Tests used the local development fixture; they did not write synthetic test records to a real user's account.

- Captured thought plus note, filed to a project, opened the brief, appended and edited a line, edited the thought, then reloaded and verified persistence.
- Cancelled a thought edit with Escape, then reopened and saved successfully.
- Raw Enter produced another line without sending. Ctrl+Enter sent two lines to two projects exactly once (four briefs). Batch undo restored records/draft in the first batch test.
- Uploaded `mobile/assets/mark.png`, cropped to 16:9, reopened crop and verified original 1024 × 1024 dimensions, opened full viewer, removed picture and undid removal.
- Attached a repo path inline; reloaded and verified attachment. Edited and removed a note, confirmed initial focus was Keep, then undid removal.
- Marked a brief done and reopened it. Checked settled question rendering and related-brief navigation.
- Created a project and verified it appeared after pins and before existing unpinned projects. Verified arrival fold, editor shortcut and expanded-folder outline/collapse.
- Follow-up fix: clicking the project capture prompt autofocuses the editor, with caret at the end. Immediate typing was browser-verified; build/lint passed and the fix was deployed. [Screenshot](screenshots/project-capture-autofocus.jpg).
- Changed project grouping, applied a glitch filter, checked the reduced result set, removed the filter and restored state grouping. Captured directly inside the project and verified collapse after save.
- Fresh tab rendered without console errors. Capture width 600 px; project main 640 px; capture prompt 600 × 50 px; figures full viewport height below 40 px pane tabs.
- Hosted `/projects` serves the production sign-in screen without JavaScript errors; authenticated production CRUD/provider round trips remain unverified in this browser session.

Screenshots: [shelf](screenshots/release-shelf-1920.jpg), [capture](screenshots/release-capture-1920.jpg), [project](screenshots/release-project-1920.jpg), [brief](screenshots/release-brief-1920.jpg).

## Automated checks

- Production web build and TypeScript: pass.
- Web lint and extension source checks: pass.
- 57 web tests and 45 repository tests: pass.
- Added regression checks for project insertion ordering, original-before-replacement persistence and failure preserving existing picture metadata.

## Acceptance still open

Per-file checkboxes remain unchecked while full parity is incomplete. Remaining primary-screen gaps include custom drag ghosts/reorder motion and complete roving focus, reusable uploaded-SVG gallery, picture notes/captions inside the thread, acquired link metadata, and original-image/crop recovery across devices (originals and crop metadata currently stay in local IndexedDB). A subsequent [capture draft follow-up](web-capture-drafts.md) verifies local attachment recovery, persists originals/crop coordinates and coordinates atomic attachment edits across tabs/panes. Simultaneous submission deduplication remains open. Source-specific menu/motion and every keyboard edge still need exhaustive acceptance.

Real agent execution, filesystem actions, pairing, streaming, rollback and remote control require an authenticated desktop host; this repository's web UI cannot establish those capabilities. Full provider login, live account sync, extension installation, closed-app push and PWA lifecycle also retain their separate integration checks.
