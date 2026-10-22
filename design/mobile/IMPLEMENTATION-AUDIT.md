# Mobile design parity audit

Source of truth: every `.dc.html` file in this directory, in R00 order. Started 2026-10-21.

Status is deliberately narrow: a source fix does not establish visual or native-device acceptance. Unchecked items remain work, including states that require a host. The design boards themselves are unchanged.

The first table records the initial review. The repair ledger below records current progress and remaining work; initial findings are not current claims.

| Board | Implementation reviewed | Initial mismatches / required work | Initial status |
| --- | --- | --- | --- |
| R00 index | app and navigation | Follow the complete board inventory below; routes alone are not completion. | Audited |
| R01 nav islands | `NavIslands`, `Icon`, `MobileShell`, `Navigation` | Substitute glyphs; wrong contextual actions (project/chat/pairing); missing sliding marker, desk arc/count/offline states, labels, keyboard transitions, repeat-tap scroll. | Open |
| R02 undo toast | `UIProvider` | Fixed viewport anchoring instead of edge owner; hidden second toast; wrong action dimensions; missing enter/exit/swipe motion and sync pill. | Open |
| R03 confirm | `Sheet`, `UIProvider` | Missing swipe dismissal, focus management, timed backdrop/panel motion; large text does not stack action above keep. | Open |
| R11 launch | `App`, `LaunchScreen`, `Logo`, `app.json` | Spinner precedes entry; native splash shows icon; corner is permanently tucked instead of peeling/flying; wrong draw/typing/caret timeline; lockup jumps into login; no returning-session short form. | Open |
| R12 sign-in | `LoginScreen`, `Button` | Lockup centered in remaining space instead of resting 122 above screen center at .84 scale; last-used marker absent; busy spinner replaces brand; scan remains enabled while provider opens; no staggered arrival. | Open |
| R13 email | `EmailScreen`, `Field` | Separate chips instead of sliding segmented toggle; missing focus/error hairlines, return-next focus, field-level recovery links, offline and lockup busy states. | Open |
| R21 dump field | `DumpScreen` | Plain uniform multiline typography; no note elbows/raw dots; field geometry differs; hint says new brief instead of next brief; no formatting selection/paste split/crop states or arrival motion. | Open |
| R22 file it | `FilingChips`, `Chip` | No shelf picker create/counts or swipe; multi-select ends on next tap; missing project icons/pins, picked count, guessed label, empty shelf new-project chip. | Open |
| R23 lately | `BriefRow`, `DumpScreen` | Blocked plate leaks into history; trailing more button replaces picture; no pending sync line/new folded corner/arrival; held bar not docked. | Open |
| R31 projects | `ProjectsScreen`, `ProjectEditor` | Grid row gap wrong; folder silhouette/sheets/count absent; missing open-glitch badges and project pictures; no folder/create/arrival motion. | Open |
| R32 project | `ProjectScreen` | Missing 50 icon/head geometry, shared expandable dump, compact scrolling head, full filters/figures; running line static; folds not persisted. | Open |
| R33 briefs | `BriefList`, `BriefRow`, `AnswerSheet` | Section glyphs missing; wrong question choice pills; missing finished line, running sweep, debrief/back states, docked held bar; choices need checkbox rows. | Open |
| R41 inbox | `InboxScreen`, `BriefList` | Sort label under header; kind sort ignores account order; missing day/kind subheads and count motion; file action is only icon. | Open |
| R42 filing | `FileSheet`, `BriefRow` | File pill absent; missing inline dashed new project/current shelf propagation and filing exit motion. | Open |
| R43 answers | `AnswerSheet` | Pill chips replace numbered checkbox rows; fixed 80 note instead of 52+; pager and transitions missing; stacked modal confirmation can hide behind answer sheet. | Open |
| R51 brief top | `BriefScreen` | Wrong heading/meta geometry; property chip/action dimensions; no run/status strip, peeking cover carousel/dots, links/colour swatches. | Open |
| R52 brief thread | `BriefScreen` | Agent lines mixed under your lines; missing settled option display, picture notes, history rail, more-in-project and markdown on thought/lines. | Open |
| R61 chat thread | `ChatScreen`, `Page` | Header/composer scroll with thread; no docked question/approval region or log; plain replies lack code/tables, steps/checkpoints; host-dependent execution remains unavailable. | Open |
| R62 composer | `ChatScreen`, `NewChatScreen`, `VoiceButton` | New chat uses separate field/buttons; missing +/model/effort and token pickers, attachments, queue tray; no fixed bottom composer. | Open |
| R63 Brief tool box | `ToolBox` | Cropped full lockup used as mark; result rows lack kind/meta and grouped states; history motion, waiting/error states incomplete. MCP implementation remains deferred by existing instruction. | Open |
| R71 chats | `ChatsScreen` | Wrong header action; scope shown as entire chip list; lately ignores unread priority; no stop all, rename/worktree/drop catalog, grouped variants. | Open |
| R72 new chat | `NewChatScreen` | Where card lacks picture and opens no picker; inline project/access lists replace sheets/composer; trusted-folder states depend on host. | Open |
| R81 desk | `DeskScreen` | Missing head presence dot, PC tile, waiting line, command tiles/output/receipts/screen/builds/control/folder states. Host runtime is not implemented. | Open |
| R82 pairing | `DeskScreen` | Camera in generic sheet instead of full scanner/corners; single code pill replaces six boxes; no expired/success visual states. | Open |
| R91 settings | `SettingsScreen`, `AccountScreen` | Same gear for every row; missing phone/PC groups, correct row details and account identity layout, control primitives/sticky compact head. | Open |
| R92 phone settings | `SettingsScreen`, `TimeField` | Missing full preference runtime, notification preview/blocked/rules/nudge limits/quiet-hours paired pad states; kind order numbers not separate badges. | Open |
| R93 agents/PC | `SettingsScreen` | Missing recipe/key/rule pages, device details, night queue, real usage meters/accounts/plan states. Host data and deferred MCP constrain several states. | Open |
| R101 search | `SearchScreen` | Extra title/header; filters dumped inline; no project grouping/recent queries/highlight, clear/cancel, project hits or held bar. | Open |
| R102 search filters | `SearchScreen` | No filter sheet/order/suggestions/typed filters/other result types; Ask requires real backend and token quote. | Open |
| R111 share | `ShareSheet` | Generic sheet geometry, boxed thought, missing chat switch/queue dots/link/editor/guessed states; multi-project chooser only saves first. | Open |
| R112 crash | `CrashSheet` | Missing delayed presentation/build tag/evidence choices/stack panel; no busy protection; buttons stacked instead of side by side. | Open |
| R113 widget | native widget/tile, `QuickCaptureSheet` | Only one native layout; medium rows/count/age/answer deep link and exact small pill absent; physical OS verification required. | Open |
| R121 hold menu | `UIProvider`, `Sheet` | Missing contextual head, destructive separator, second pages, disabled explanation interaction and lift/slide gestures. | Open |
| R122 menu catalog | screen menu callers | Incomplete ordered action catalog for projects/folders/docs/pictures/messages/code/commands/desk. | Open |

## Verification log

- Initial review: read every board's geometry, motion, behavior, and accessibility specification; compared corresponding screen and shared-component sources.
- Branch `fix/mobile-design-parity` created. The user requested a full checkpoint including the concurrent `CLAUDE.md` instructions.
- Strict TypeScript, lint and the existing nine unit tests pass. Web export and Android debug compilation passed.
- Browser fixtures use actual components with isolated in-memory data. Checked normal/raw dump glyphs, multiline editing through character/Return insertion, projects/head/sections, and answer checkbox → wave off → keep with picks retained and focus restored.
- Browser checks caught full-viewport sheet width and missing web ARIA states. Source fixes landed; rebuilt visual verification remains required.
- Phone debug install exposed `Unable to load script`, not application UI; it is **not acceptance evidence**. Metro stopped. Current source is being packaged as a standalone APK; Brief data is preserved.
- ADB initially timed out despite a connected device. After unlock, elevated ADB echo succeeds. Continue physical checks against the standalone install.
- Follow-up logo correction, 2026-10-21: rebuilt and installed the standalone release-variant APK preserving data. Reviewed a connected-phone cold-launch recording through drawing, chevron flight, typing and resting sign-in. No chevron clipping or vertical typing-cursor overlap remains; QR login glyph is visible. Filtered Brief process error log is empty. `uiautomator` could not reach idle during the blinking lockup; this check uses the actual recording/screenshots, not a stale hierarchy.
- User-directed geometry override: entry mark is 84 instead of 60, shrinking by 8% instead of 16%. Entry and resting auth lockup share these values; original board is unchanged. Expanded native SVG viewport contains the flight. One visible text prefix places the vertical `|` after measured letters with a 0.1 em gap, replacing percentage positioning and separate character layouts.

## Fix log

Every row below is **partial** unless explicitly marked open. No board is complete until its states are checked on the packaged app. Design originals are unchanged.

| Board | Repairs in source | Remaining acceptance / mismatches |
| --- | --- | --- |
| R01 | Approved paths and 54/180/54 islands; root repeat-scroll; timed hold labels; keyboard focus with pointer filtering; 140 ms mode/sort stroke morph; waiting-count pulse, app text scaling and offscreen keyboard/accessibility exclusion. Browser matrix and fresh APK project/sort/keyboard checks recorded. | Physical assistive hardware, OS font/reduced motion and real host running/waiting matrices; route-context changes retain a crossfade. |
| R02 | Edge-owner anchoring, backing toast, 32 action, timed exit and hold labels; modal timer pause. Capture/file/archive/deletion undo restored and invoked after native process restart. | Complete sync/offline/reconnect, host/push/update/haptic, screen-reader and competing-owner matrices. |
| R03 | Timed panel/backdrop and confirmed-action exit; native grabber hit bounds/capture, swipe/Back keep verified; web focus trap/restore and large-text stacking. | Physical TalkBack/hardware focus, OS large text and complete nested-sheet transitions. |
| R11 | Ink native splash with transparent icon; horizontal logo, draw/peel/flight/tuck/letters/caret; short entry, skip, reduced fade/session hold; options share rise clock from 6.62 s without replay. Expanded SVG viewport and measured-prefix vertical cursor checked in phone recording. Larger 84/.92 geometry follows user's correction. | Warm/update/deep-link/slow-session/reduced-motion matrix and full native-to-JS continuity. |
| R12 | Larger resting lockup, bottom 52 buttons/10 gaps/24 gutter, last-used dot, busy brand/dimming; full-screen scan frame and pending lockup. Approved QR login glyph checked on phone. | Offline/LAN, success fold/tuck, expired/approval scanner states, last-used explanation and legal destinations. |
| R13 | Sliding 36 toggle, field focus/invalid state, return-next focus, recovery link, mapped login error and busy lockup. | Native keyboard, offline/rate-limit/create/recovery/success matrix and SMTP. |
| R21 | Shared normal/raw first-line/note styling and gutters, correct hint, paste-split action and formatting selection. Web Return/edit preserves value. | iOS rich notes, inline markdown rendering, selection/crop/arrival and native IME. |
| R22 | Shelf picker/create/counts/swipe, persistent multiple picks, project icon/pin, picked count, guessed kind, dashed empty-shelf create. | Physical gestures, large text, accessibility and exact motion. |
| R23 | History plate correction, thumbnail/pending sync/folded corner/arrival, file pill, docked held toolbar with islands hidden. | Exact unfold/exit and crash/voice/picture variants; device selection. |
| R31 | Count, 18 row gap, folder silhouette/sheets/count/measured outline, pin/glitch badges. | Folder creation, project pictures, expanded-folder proof and full motion. |
| R32 | 50 icon/head, compact header, shared expandable capture preserving notes, real running line cycle, persisted folds. | Full filters/figures/pictures, exact scrolling/motion and host running states. |
| R33 | Kind-order sections/glyphs, numbered question rows, docked held toolbar. | Finished/running/back/debrief/figures variants and device states. |
| R41 | Inline heading count, right sort, account kind order, needs-you first, day/type subheads, file pill. | Count/filing motion, native multi-selection/offline. |
| R42 | Labelled file pill, current shelf propagation, dashed new project. | Filing exit motion, durable undo/restart. |
| R43 | Numbered 24 checkbox rows, 52+ note, same-sheet wave-off confirmation preserving picks, explicit web checked state. | Pager/choice transitions, native focus/keyboard/back, offline/concurrent answers. |
| R51 | Peeking cover carousel/arrows/dots/counter and real state-specific status strip. | Heading/meta/property geometry, links/colour swatches, full picture actions. |
| R52 | Markdown thought/lines, separate agent debrief, history rail, more-in-project, durable add-line. | Settled choices/picture notes, edit/quote actions and complete history. |
| R61 | Fixed header/composer, approval/questions docked above it, accessible log/near-bottom follow, user tail, code/copy/tables. | Host execution/stream/stop, steps/checkpoints, all message and keyboard states. |
| R62 | Shared fixed 24-round composer, 15/1.45 words, hairline controls, 38 send/mic, access/model and brief attachment entry. | Real model/effort catalogs, token/file/skill pickers, attachments/queue; voice/device. |
| R63 | Mark-only logo and corrected border/lime inset. | Grouped kind/meta, history/waiting/error states. MCP server remains deferred. |
| R71 | Search header, compact scope, unread-first lately, real stop-all requests and rename/drop. | Worktree/race/night/group variants, complete menus and host checks. |
| R72 | Where card with 40 icon/path/PC and real picker; agent chips/access in composer; attached brief chooser/durable queue. | Host trust and availability, complete model/effort states, device acceptance. |
| R81 | 48 PC tile/presence, real waiting-chat entry, PC selector. Removed chats incorrectly presented as host jobs. | Host commands/output/receipts/screen/control/previews/builds/folders/multi-PC. |
| R82 | Full camera/240 frame/scan line; one accessible input rendered as six 40×54 cells; real RPC drives confirmation. | Native permissions/scan/expired/retry/success; real host pairing. |
| R91 | Phone/agents/PC groups, specific row icons, actual profile/provider identity, PC picker/build version. | Complete sticky head/control/account states and device accessibility. |
| R92 | Separate density/text controls, text-size runtime, numbered kind order/reset/undo, opens-on/fold preferences. | Wire all density/order/fold runtime; notification/preview/rules/nudge/quiet-hours states. |
| R93 | Existing real recipe/rule/PC paths retained; no fabricated usage/update success. | **Open:** key/recipe/rule/device/night/usage/account/plan catalog; host and deferred MCP dependencies. |
| R101 | 46 field/clear/cancel, six recent queries, project grouping/hits, highlighted matches, chat/debrief/doc/attachment-name results, held toolbar. | Exact cross-group ordering and scope/time semantics, OCR, native keyboard/back. |
| R102 | Filter sheet/order, typed kind/state/in suggestions, filter-only listing, persisted order. | Typo variants and Ask cost/stream/sources backend/states. |
| R111 | Capture geometry/inset editor, durable draft/picks, guessed kind, queue dots/link/chat switch; stable IDs/atomic multiple projects/retry. | Physical OS queue/image/offline/restart, rich link/picture/edit and direct chat handoff. |
| R112 | 400 ms delay, build tag, selectable stack/evidence, busy guard, side-by-side buttons. | Native/JS restart and complete screenshot/log/evidence states. |
| R113 | Small pill/dump glyph, medium layout/Geist, real question/project, genuine sync time, signed-out/stale/answer link. Quick capture now atomically saves all picks and note lines. | OS placement/resize/refresh/tile/deep links and native capture restart. Count/age/deep-link behavior already existed and was extended. |
| R121 | Optional contextual head/icon/subtitle, destructive divider, disabled reasons and shared focus/swipe groundwork. | Supply context from callers; second pages, lift/slide and all disabled/action states. |
| R122 | Existing basic project/brief actions and new chat rename/drop retained. | **Open:** complete ordered line/doc/picture/message/code/command/desk catalog and undo equivalents. |

Continue shared shell and auth device acceptance first, then remaining rows in order. A successful build or route does not establish a matched board.

- Continuation 2026-10-22: R01–R03 evidence and unresolved acceptance are recorded in [shell verification](../../docs_dev/mobile-audit-followup/verification.md). This update does not close the full audit or external auth/host prerequisites.
