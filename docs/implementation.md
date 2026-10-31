# Implementation and verification ledger

This file tracks actual work. A board is complete only after its behaviors, error states, accessibility and real data path are verified. A route or screenshot alone does not count.

## Current unit

Standalone database/auth and the mobile rewrite. This is an unfinished preview, not a completed implementation of every approved board. Mobile is a new Expo app under `mobile/`. Web and Electron are later apps; their designs define some shared contracts but their UI implementation is outside this unit.

## Verified

### R01 desk navigation correction · 24 October 2026

User review caught an incorrect inset dashed SVG ring. Offline/unpaired desk now
uses the button's actual dashed border. This also corrects desk-selected dimming,
Chats-only waiting count, stale offline-running indicators, arc geometry and
pressed colors against R01. Earlier shell lifecycle verification did not establish
complete visual acceptance.

Typecheck/lint, 55 tests and standalone ARM64 build pass. Fresh APK installed;
native screenshots verify unpaired outer border and selected desk styling. Other
PC states were verified through the real-component browser fixture, since no PC
is paired on the phone. [Evidence and limits](../docs_dev/mobile-desk-nav/verification.md).

### R11 external entry and launch timing · 24 October 2026

Initial/live links and notification responses now share a durable pending target
above the auth UI boundary. Explicit capture/inbox/brief/question/chat/project
routes wait for navigation/data hydration, preserve account-tagged targets and
deduplicate notification responses. Launch waits for entry/share inspection and
bypasses animation for external entry; asynchronously restored sessions can use
the reviewed short path. Interrupted native sheet dismissal settles reliably.

Workspace checks, all 55 tests, web export and final standalone ARM64 build pass.
Fresh installed APK passed cold/warm links, repeat capture, capture-to-inbox,
missing/malformed chat, Android text share and share restoration after restart.
The disposable share was filed then undone and absent after cold start. No crash
popup/backdrop returned; filtered process error logs were empty. Real OS push taps,
signed-out callback handoff and the rest of auth acceptance remain open.
[Entry verification and no-animation fixture note](../docs_dev/mobile-entry-routing/verification.md).
### Terminal multi-agent installer and local scope · 26 October 2026

The install command now opens a keyboard-driven terminal picker for Claude Code,
Codex, Antigravity, Cursor, Gemini CLI and GitHub Copilot CLI. Select all or any
subset; choose global/current-project scope and MCP/skill components. Paths are
shown before installation, current-project scope is the default, and cancel
writes nothing. Client adapters use their distinct HTTP fields and config paths.
Token-free setup installs skills only. Claude receives its three slash commands.

Config preflight covers every selected agent before writing. JSONC preserves
comments and unrelated settings; TOML preserves values with an exact backup.
Local credential files/backups are Git-excluded; tracked files are refused.
No browser or local server is started. Arrows move, Space toggles, A selects all,
and two Enter presses review then confirm. Esc returns to selection; Q/Ctrl-C
cancels. Terminal input supports piped bootstraps and restores raw mode/cursor.
Tests cover all six clients in both scopes, malformed config, custom homes,
cancellation, retry after failure and duplicate confirmations. Interactive PTY
acceptance selected all six and installed into a disposable project without
modifying real agent config. The initial graphical picker was replaced at the
user's clarification that a TUI was intended.
Published PowerShell and sh commands pass six-agent global/local setup checks.
The terminal fixture confirms select-all, path review, installation and clean
cancellation with exit code 0; disposable files are removed. A standalone child
test guards against stdin keeping the installer process alive after cancellation.

### Cellar-style install commands · 26 October 2026

Agent access on web/mobile now copies Windows PowerShell or Mac/Linux sh install
commands for Claude Code. A fresh token enables full MCP setup; otherwise only
the skill and three read-only lookup commands are installed. One shared builder
validates tokens before embedding them in shell text. Installer downloads all
skill files before writing, preserves unrelated config, refuses malformed config,
backs up previous config and uses atomic replacement. Disposable-home tests cover
setup, refresh, reruns, token validation, failed downloads and concurrent edits.
Public installer files are generated from `mcp/skill/` during web builds.
Firebase deployment verified all eight hosted assets against the current build.
Both published PowerShell and sh full-setup commands ran in disposable homes,
preserved another MCP server, produced exact backups and installed all commands;
token-free reruns left MCP config unchanged. No real agent configuration changed.
Skill validation, shell syntax checks, workspace typecheck/lint and web/mobile
exports passed. Browser confirmed the install copy control and success toast.

### MCP prompt copying · 26 October 2026

Shared prompt builders now drive brief, multi-selection and project copy actions
on web and mobile, including project menus. Prompts carry full stable IDs and
the MCP read/claim/report/finish sequence; project prompts select open,
unarchived work and follow pagination. Plain “copy with notes” remains separate.
Clipboard failures show errors rather than success, and empty selections do
nothing. Five shared tests cover prefix collisions, mixed/unfiled projects,
duplicate picks, multiline text and project scope. Browser copy/paste verified
the generated brief prompt; its unsent preview draft was cleared afterward.
Both exports, workspace typecheck, lint and root/web regression tests passed.

### Brief MCP and app agent access · 26 October 2026

The dedicated Brief backend now exposes 23 Cellar-equivalent MCP tools with the
`brief_` prefix. The migration and Edge Function are deployed. Claims, questions,
answers, findings and settlement update the same records both apps already sync.
Settings → agents on web and mobile provides labeled token minting, one-time
config copy, metadata/last-use listing and revocation. Token secrets stay outside
client snapshots/outboxes. A phone-testing preference is exposed to orient.

Live SDK integration covers all tools, competing claims, owner isolation,
idempotent mutation replay, app/chat answers, private picture ownership including
forged storage paths, documents, history, parking and immediate revocation.
Disposable accounts and stored test pictures were removed. Workspace typecheck,
lint, existing root/web tests, MCP protocol tests and both web exports pass.
Both app settings screens were inspected in the browser. This verifies the mobile
web preview; the native app still needs a rebuilt/installed APK for device QA.
App binaries/hosting are not published by this unit. [Setup](mcp/setup.md) and
[published tools](mcp/current-tools.md) distinguish this version from the broader
future contract. Existing desktop-host limitations remain.

### R01–R03 lifecycle and crash-prompt fix · 24 October 2026

Toasts preserve remaining time across coverage/backgrounding and consume queue
actions once. Shared display preferences reach overlays; confirmation uses the
approved filled destructive color, keyboard dismissal and stronger nested focus
handling. Pushed pages preserve scroll, and browser history follows app navigation.
Native sheets start their entrance after Modal.onShow.

At the user's request, R112 dismissal now persists per crash occurrence instead
of reopening an old report each start. Build/install identity suppresses stale
reports; newer genuine events remain eligible. Native recording installs once,
and crash presentation waits for foreground dump without competing overlays.

Workspace typecheck/lint, 45 tests, web export and standalone ARM64 APK build pass.
The fresh build is installed. Native undo survived seven seconds in background
and was used; the disposable capture stayed absent after restart. Three final
cold starts opened dump without a crash prompt/backdrop; filtered process error
logs were empty. New-event reporting and dismissal were checked with unit tests
and an isolated real-component fixture, without inducing a fatal crash on the
owner's phone. Detailed evidence and remaining acceptance:
[lifecycle verification](../docs_dev/mobile-foundation-lifecycle/verification.md).

### R21 photo crop · 22 October 2026

- Replaced native picker editing with Brief's full-screen crop screen: free, square,
  4:3, 3:2 and 16:9, thirds grid, corner handles, dimmed surround and `use it`.
- User refinements: Free defaults to the complete picture; two explicit left/right
  buttons rotate the photo by 90 degrees. A stable canvas responder handles resizing
  and moving; corner targets are 96 × 96 logical pixels and extend into the gutters.
- The 64 px draft thumbnail opens the cropper; its separate cross removes the picture.
  Original bytes, MIME and dimensions are saved with the durable draft, together with
  the selected crop region, ratio and rotation. Reopening restores the last selection
  over the original, including after restart; it never resets to the full frame.
  Only the confirmed crop is
  uploaded when the brief is dropped. Older drafts without an original use their
  available image.
- Typecheck, ESLint and 22 unit tests pass, including pixel bounds, all four resize
  corners, rotation dimensions, expanded hit areas and original retention through
  repeated crop/save/restore and restoring the saved selection at different screen
  sizes after rotation. A fresh ARM64 release APK builds and is installed.
- The user confirmed dragging and the updated design on the physical device.
  Final original-retention device checks are pending phone unlock; no new brief has
  been submitted during this task.

- Brief remote identity checked against the env URL; Ping is separate.
- Legacy Brief database reset: zero old public tables and auth users before fresh migrations.
- Core and workspace migrations applied transactionally; Supabase security advisors reported no issues.
- Migration versions and exact applied SQL recorded in remote migration history.
- Real API tests: email login/bootstrap; atomic capture and rollback; two-account RLS and cross-owner parent rejection; questions/unblock; history; project removal preserving notes; private files; five-minute single-use PC pairing; device login requiring owner approval and recipient proof; OTP replay rejection. Disposable accounts removed.
- Browser smoke test: email sign-in → normal multiline capture → brief and notes → create project → file from inbox; inbox count changed from one to zero with undo offered.
- Strict TypeScript, lint, capture tests and web export passed. Android ARM64 debug and standalone preview APK builds passed. Launcher/splash assets now come from the approved vector mark.
- Shelf picker creates/renames/removes shelves; project editor uses the 15 approved R31 icon paths. Folder menus rename, move with contents, take a project out and ungroup. Shelf/folder position survives restart.
- Imported Cellar project image icons render alongside the named SVG icons, including collapsed folder thumbnails and expanded folder projects. Browser verification loaded all ten original images without console errors; the disposable account and project fixtures were removed. A one-time update saved randomized colours for all 22 migrated projects using the existing seven-colour palette, preserving icon bytes and every other project field. A freshly built ARM64 standalone APK was installed on the owner's phone; project grids, folder icons and colours were verified, including persistence after restart. ReactNativeJS, ReactNative and AndroidRuntime checks returned no warnings/errors; separate process logs contain Android HWUI/ashmem startup diagnostics.
- Page reloads and background sync do not display a pull-to-refresh spinner. The native refresh indicator and Android indicator background are transparent and kept offscreen during the pull gesture, which still calls the same retry/sync operation. Android forces the indicator alpha during a pull, so transparency alone leaves a dark arc.
- Folder moves and shelf/ungroup preservation pass real two-account API checks. Offline overlays preserve notes and immediately reflect parent changes; unit checks cover both paths.
- Confirmed destructive changes for briefs, lines, projects, shelves and folders persist as held outbox batches before the undo toast appears. Browser test confirmed drop → reload → undo restores the brief and its note. A held change returns with a fresh undo window after restart; sign-out leaves it scoped to the same account.
- Native dump capture keeps its title visible while notes grow. Title and note editors use matching text measurements without internal scrolling; one 2 px SVG rail joins every note arm and rounds the final elbow, including wrapped notes. Return moves into notes after Android applies the visible layout; Backspace at the start rejoins the first note to the title. The split suggestion is triggered by multiline clipboard insertion, counts every nonempty line in the resulting draft and shares the avatar row without moving the composer. Web uses its paste event and the same whole-draft count.
- On 22 October 2026 a freshly built ARM64 standalone APK was installed and checked using ADB: title plus one through four notes, wrapped notes followed by another branch, empty-note Backspace, copy/paste, the five-line split count, raw mode showing `drop 5`, and draft restoration after force-stop/relaunch. The title stayed at y=360 with and without the paste hint. Filtered ReactNativeJS/ReactNative/AndroidRuntime logs were empty. No brief was submitted. Screenshots and the APK remain in local `.tmp/capture-fix/`. Windows Device Guard blocked the bundled Hermes compiler; the verification APK embeds minified source JavaScript with the Hermes runtime unchanged, using a local generated Gradle task override. No Windows policy or tracked build configuration changed.
- Fourteen unit checks pass, including capture editing/paste counts, late draft hydration and a previous project's send completion. Project capture and chat replies wait for durable outbox persistence before clearing text.

Current advisor results include the existing Auth warning that leaked-password protection is disabled. Schema/RLS/function checks have no reported findings. Production release still requires reviewing that Auth setting and the upstream dependency audit noted in `development.md`.

## Pending external setup

- Google/GitHub provider clients are now configured and enabled for brief. Owner-browser tests verified both consent/callback paths and authenticated data loading. Google stays in external testing mode with the owner-approved test account. Native callback and deployed Firebase verification remain open; complete redirects and setup live in `auth.md`.
- Production hostname, SMTP, legal document destinations and release signing need real configuration; design copy alone does not establish ownership or deployment.

## Remaining acceptance scope

The current file-by-file design audit and repair ledger is [design/mobile/IMPLEMENTATION-AUDIT.md](../design/mobile/IMPLEMENTATION-AUDIT.md). It supersedes stale visual-gap descriptions below while preserving unfinished acceptance. On 21 October 2026 a freshly bundled standalone APK was installed on the connected phone. Cold-launch video confirms the complete unclipped chevron flight, vertical typing cursor after measured letters, larger 84 px entry shrinking only 8%, and the approved QR login icon. Brief process error logs were empty. These targeted checks do not establish acceptance for the other screens or all auth states.

Follow `R00-index`: shell and undo/confirm; launch and every auth path; durable dump, filing and lately; projects and all list views; inbox and answers; brief properties/thread/history/media; chats/composer/tool boxes; pairing and desk; every settings section; search/filter/ask; share/crash/widget/quick tile; hold menus and their accessible alternatives.

Desk-dependent flows require a working Brief host and trusted transport. MCP server implementation is deferred by user instruction; only the complete agent-facing contract is rewritten now. Never simulate agent work or present mock usage meters, runs, successful pairing or approvals as real.

| Boards | Implemented path | Still required for board-complete acceptance |
| --- | --- | --- |
| R01–03 | Root repeat-scroll, timed hold labels, keyboard focus, mode/sort stroke morphs, live badges; overlay-aware toasts and animated native swipe/Back confirmation; durable capture/file/archive/delete undo verified after process restart | Physical assistive hardware/system font/reduced motion, offline/reconnect stress, host/push/update/haptic states and complete nested-sheet matrix |
| R11–13 | Launch/skip, email/create/recovery, Google/GitHub wiring, secure device-code backend and scanner/approval UI | SMTP delivery verification, exact corner/wordmark animation and all auth visual states, physical scanner/recovery tests, offline LAN device handoff |
| R21–23 | Normal/raw durable capture, multi-project chips, kind choice/guess, image outbox, last twenty briefs, hold/copy/send | Rich editor elbow/note typography, exact capture/arrival motion, crop shape choices, complete share-to-chat behavior and native restart/offline stress tests |
| R31–33 | Project creation/edit/pin, 15 approved project icons, shelf create/rename/delete, folder menu/move/ungroup, remembered shelf/folder folds, project capture, state/kind/day lists, filters, multi-hold/actions | Folder creation, project pictures, exact folder geometry/motion, shelf swipes, glitch badges, all filters and figures presentation, host live-step/running/back states |
| R41–43 | Inbox filing with undo and multi-question answers/picks/notes/wave-off | Exact day/kind grouping, pager transitions, comprehensive multi-selection and offline/concurrent answer scenarios |
| R51–52 | Properties, notes, docs, private pictures/viewer, history, copy/archive/drop, durable brief/line removal undo | Full edit/history presentation, picture-note variants, cover swiping, link/colour rendering, live run strips |
| R61–63 | Saved message stream, queued chats/replies, access, voice transcription, approval/question controls, Brief-only tool box renderer | Host execution/streaming/stop confirmation, model/effort and token/file/skill pickers, queue tray, attachments, formatted code/tables, checkpoints and every tool-box state |
| R71–72 | Chat scope/search, state groups, new project chat with attached briefs and fixed agent | Trusted-folder choices and host trust confirmation, race/night/worktree variants, complete chat menus and live unread/stop behavior |
| R81–82 | Real account-scoped expiring PC pairing RPC; typed/scanned path; PC/folder/job data | Brief host registration/runtime, command tiles/output/receipts, local screen/control consent, previews/build install/phone mirror, full multi-PC/forget states |
| R91–93 | Own account/profile/password/provider link wiring; saved preferences, recipes/rules, kind order, basic notification permission/foreground handling, device code, widget/tile entry points | Every preference's runtime behavior, complete notification routing/background push/nudges, key/recipe/rule review states, usage/accounts/night queue host integration, update delivery, token UI consistent with documentation-only MCP scope |
| R101–102 | Case-insensitive thought/note/doc search including archive, scope, kind/state filters, query retained on back | Project/chat/debrief/picture result types and highlights, recent queries, typed filter parsing, ordering, Ask cost/stream/sources backend and states |
| R111–113 | Native text/image share target with durable intake, quick capture, Android widget/tile, consent-first JS/native crash record | Physical OS verification, complete share queue/editor/chat states, crash screenshots/log/evidence choices, widget layout/deep-link/age/accessibility acceptance |
| R121–122 | Shared accessible menu entry points and basic per-item actions | Complete ordered action catalog, second pages, lift/slide gesture behavior, disabled explanations and destructive/undo equivalence |

Nothing in this table is waived. It is the remaining work queue. Do not merge this preview as a finished rewrite or mark the overall task complete while these criteria remain open.

### R32 project view — 22 October 2026

Implemented the reference head and compact scroll title, PC/agent status pill and
paging motion, project capture with title/notes and undo, state/kind/day popover,
kind/state/agent filter sheet with removable chips and match counts, empty states,
question choices, running steps/progress, unread debriefs, folded finished summary,
project options and figures. Project navigation now keeps the projects tab selected.
Views and folds persist per project; filters reset on leaving the project.

Validation: workspace typecheck, lint and all 31 tests pass. Production web export
and Android release APK build pass. The initial fresh APK was installed and the
project head/controls/groups appeared in the device accessibility tree. Full native
interaction testing was stopped when the phone was in active use. An isolated
browser fixture exercised view changes, combined filters/counts, chip removal,
offline presence, capture focus/title/note/drop/undo, options, figures and the compact
scroll header. Host-driven run/debrief updates and the final APK's native keyboard,
large system font and restart/offline persistence still need physical-device checks.

### R01–R03 shell continuation — 22 October 2026

The navigation handoff was resumed with a committed real-component browser fixture and fresh standalone Android APKs. Browser tests covered every root repeat tap, project/pairing return, hold release/expiry, pointer versus keyboard focus, synthetic live states, fixed island geometry, app text scaling and forced reduced motion. Offscreen islands now leave keyboard and accessibility navigation. Native tests covered project return, sort cycling, keyboard hide/restore, signed-in restart, confirmation Back and grabber swipe.

Capture/file/archive/deletion undo was observed before process stop, restored after restart and successfully used. Test captures were removed. Native modal testing exposed countdown behind a crash sheet; shared overlay registration now pauses covered toasts. Browser confirmation traps/restores focus and both confirmed actions and timed-out toasts animate out. Details, reproducible fixture command and remaining acceptance: [shell verification](../docs_dev/mobile-audit-followup/verification.md).

Strict TypeScript, lint, all 32 tests, production web export and ARM64 release build pass. Live API checks pass and end with verification fixtures removed. Physical assistive/system-preference matrices, complete auth delivery/scanner/provider states and host-dependent acceptance remain open.

### R21 Android capture editor fixes — 22 October 2026

Android capture now uses one native editor for title and notes, preserving
paragraph typography and the tree gutter. Return and held Backspace keep one
input connection; native edit revisions reject stale React updates. Native
layout reserves the trailing blank row so typing its first glyph does not resize
the editor. The same editor powers project capture and retains its autofocus.

A fresh standalone ARM64 APK passed soft-keyboard repeated Return, continuous
held deletion through the title, first-character sizing, wrapped/empty notes,
raw-mode switching and draft restart checks. A reusable device regression script
also passed in normal dump and expanded project capture. Typecheck, lint, all 32
tests, web export and Android release build passed. Evidence and remaining test
limits: [capture verification](../docs_dev/mobile-capture-fixes/verification.md).

Follow-up screenshots exposed overlapping note indentation and a final empty
note caret before the branch. Exclusive nonempty formatting spans and an
internal display-only end guard now keep both text and caret in the note column.
The guard is excluded from the draft, accessibility text and selection range.
A fresh APK was installed; corrected screenshot geometry and the user's direct
phone check confirm the fix. Screenshot regression checks now cover the missed
positions; the expanded write-driven script remains available for an idle phone.
