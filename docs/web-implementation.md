# Web implementation ledger

Latest desktop repairs and browser acceptance: [25 October fullscreen pass](web-desktop-repair.md). That dated report supersedes the older local test counts and browser-access limitation below; backend and host gaps remain explicit.

Original branch: `feat/web-app`. Worktree: `C:/Users/MSI/.codex/worktrees/brief-web/brief`.

The initial draft review base was `chore/web-foundation-base`, a fixed ref at the pre-existing `4cec495` checkpoint. The foundation/audit history has now been reconciled with main. On 22 October 2026 the user explicitly requested pushing and merging all branches, including this development checkpoint. This integration preserves the acceptance gaps below; it does not mark the web app complete.

The user's parallel mobile work stays in its existing checkout. This branch adds the standalone React/Vite web app and a shared pure TypeScript package. No Cellar source, mobile UI, database migration, or desktop host is included.

## Design coverage

The final `design/web/W00-index.dc.html` defines the order; its references to approved phone behavior remain authoritative. A connected screen does not mean all states have passed visual acceptance.

| Boards | Implemented | Remaining acceptance |
| --- | --- | --- |
| W001–W004 | Narrow/wide rail, islands, pane tabs, split, snap divider, tab transfer, follow for brief rows, palette, menus, dialogs, undo, keyboard navigation | Three panes and tunneled preview; complete palette groups/actions; linked/draft tab states; full scroll/draft and focus acceptance |
| W101 | Entry logo timing, provider popup/fallback, email signup/sign-in/reset/recovery, last provider | Exact origin redirect allowlist; signed-out browser QR protocol; terms/privacy destinations; provider popup and recovery end-to-end acceptance |
| W201–W203 | Thought with notes, raw line splitting, kind/project filing, formatting, persisted text/files, multi-project drops, lately, undo restoring draft/files | Final editor/selection/caret and crop browser QA; exact transitions and all empty/offline states |
| W301–W304 | Shelves, folders, project CRUD/pin/move, tiles, state/kind/day/board views, safe lane moves, range selection, project and up-next ordering, saved folds/filters, resized figures | Full folder/shelf order and keyboard grid; project artwork; board card/drag motion and filter/fold acceptance |
| W401–W403 | Waiting-first inbox, date groups, multi-filing with child copies/undo, numbered question picks, note answers and wave-off | Selection spanning groups; all answer/filing keyboard and dismissal states |
| W501–W502 | Editable thought/properties, notes, docs, history, questions, related briefs, debrief and adjacent chat, private/local pictures | Full image gallery, original-preserving recrop, zoom/download/note attachments; host-backed repo docs and preview |
| W601–W602 | Stored chat stream, code/tool steps, copy, renamed chats, replies, per-chat text drafts, files, model/access/effort, docked question/approval decisions and notes/later, persisted file drafts, explicit browser dictation, queue/steer payloads and stop state requests | Actual host consumption/receipts; queue edit/promote/drop; edit-from-here branching and checkpoint restore; per-session command grants; dictation acceptance; host file and command pickers |
| W701–W702 | Chat list/find/agent filter, adjacent thread, new chat from briefs/project/trusted folder, queued offline PC requests | All filters/grouping/shortcuts, multiple PCs and exact list states; confirmation from a real Brief host |
| W801–W803 | Pair RPC, PC picker/rename/forget, slots, stored command queue, trusted folders and screen waiting state | Desktop host, commands discovery/execution/output, folder trust on PC, screen/control/clipboard transport and same-network detection |
| W901–W905 | Settings navigation/find, persisted account/browser controls, recipes/rules, account linking/reset, JSON and Markdown export, display density/text/glyphs/motion, notifications while open, quiet/held delivery and tab counts | Notification action buttons/sound/held-count UI and lifecycle QA; Polish UI; runtime enforcement of agent/branch/check/reply settings; encrypted/tested API keys; digest/night-shift scheduling and backups |
| W1001–W1003 | Brief/note/archive/chat/debrief/doc search, picked filters, typed aliases, exact phrases/exclusions, close matches, date filters, result navigation/highlight | Typed filter-to-chip/suggestions, OCR/PDF indexing, AI answers with citations/cost, did-you-mean and full snippets |
| W1101–W1103 | Quick capture, paste/drop, crop/rotate/ratios, PWA shell/share target, extension popup/context/shortcut capture and durable account-bound bridge | Install/share/offline lifecycle QA; extension end-to-end; picture capture stores source URL rather than downloaded bytes; original crop retention |
| W1201–W1202 | Context menus for briefs/projects/folders/tabs/chat/messages/docs and relevant mutations | Full menu matrix and pointer/keyboard placement/state acceptance |

## Data and backend boundaries

- Uses only `brcwbinkffupgsebwbpl.supabase.co`, Brief's dedicated backend. Environment files are ignored.
- Clients use public credentials and authenticated RLS. Service credentials are confined to the optional verification script.
- IndexedDB cache, outbox, uploads, and drafts are scoped by user. Queue updates are atomic, and Web Locks serialize flushes across browser tabs. BroadcastChannel shares cache/outbox changes; text drafts notify other tabs. Extension requests retain their originating account and cannot write into design fixtures.
- Stable row IDs support replay; mutations are chunked to the existing RPC's 100-operation maximum. Deferred destructive mutations share a five-second undo deadline.
- Project deletion returns briefs to the inbox. Multi-project filing copies notes, questions, docs, and attachment references; undo removes created copies.
- Brief/chat links read both relation rows and queued message payloads. Existing RPC does not accept composite `chat_briefs` writes.
- A queued record or stop state is not proof that an agent ran or stopped. This repository has no Brief desktop host consuming these requests. Cellar's transport belongs to a different backend and is not used.
- Current device-login service starts from an authenticated phone QR. W101's inverse signed-out-browser QR flow needs a compatible protocol. The login screen does not generate a fake usable code.
- Long-lived local attachment blobs need eviction/orphan cleanup. Removing a reference does not delete shared remote bytes. Permanent outbox errors remain retained; recovery UI needs completion.
- PWA caching is a shell fallback, not verified offline installation acceptance. Notifications do not work while the app is fully closed without a push service.

## Deployment

Deployed this React/Vite checkpoint to Firebase project/site `debriefit` through Firebase CLI on 22 October 2026. Primary URL: `https://debriefit.web.app`; alternate: `https://debriefit.firebaseapp.com`. Only `web/dist` is published, with SPA rewrites and cache headers recorded in `firebase.json`.

Dedicated Brief Supabase Site URL is now `https://debriefit.web.app`. Ten exact redirects retain all existing native/mobile-preview entries and allow both Firebase domains' roots, `/auth/callback`, and `/reset`. Auth-only CLI diff/push changed exactly those two properties; readback confirmed other exported settings unchanged. No schema or mobile changes were made.

Deployment verification passed 11 SPA routes, SHA-256 comparison of all 25 deployed files, HTML/asset/service-worker cache headers, and alternate-domain callback/reset routes. Brief Auth settings remained reachable with Google/GitHub enabled; both authorization endpoints returned redirects to their expected provider. These checks do not establish a completed consent/session browser round-trip.

This deployment was explicitly requested for the current checkpoint; it does not close the unfinished canvas/host acceptance criteria above.

## Verification

Latest local checks: 37 web/domain/extension regression tests; 29 existing repository tests; monorepo lint and typecheck after a fresh npm ci; production Vite build and unchanged mobile web export; extension syntax/package checks. Final command results belong in the PR.

Dedicated-backend verification creates a disposable account, signs in as it, and passed capture plus notes, filing, blocked-question cloning/cascade, answer state transitions, done/archive, settings persistence, queued chat/message writes, project deletion preserving notes, and anonymous isolation. The disposable account was deleted. Existing user rows were not changed.

Earlier browser checks at 1440 × 1000 confirmed shelf/project rendering, captured a thought with a note, reloaded it successfully, answered a question, used the palette, and opened a result beside the inbox. They found and led to fixes for environment loading and modal context.

The later local browser preview was rejected by automatic approval review because its usage limit was exhausted. No alternate browser transport was used to bypass that block. Changes made afterward (including final editor/crop, reorder, filters, folds, search, figures, pane fixes, dictation, waiting docks and notifications) have not received browser acceptance. Responsive widths, full canvas comparisons, OAuth, multi-tab races, and extension lifecycle remain unverified.

## Remaining acceptance

Integration validation on 22 October 2026 passed after a fresh locked dependency
install: workspace typecheck and lint, 32 repository tests plus 37 web tests,
mobile production web export, Vite production build, and extension source/package
checks. Mobile capture runtime sources are preserved. The separate web checkout's
uncommitted Firebase configuration files were not included in this merge.

Close each remaining canvas group with browser evidence. Complete browser-only behavior first, then coordinate the missing Brief host/device-login contracts without importing Cellar UI. The user's integration request changes the branch merge gate, not these acceptance requirements.


## Attachment sync recovery — 25 October 2026

Clipboard image filenames containing braces were used verbatim in Storage keys.
Supabase rejects these keys, leaving the persisted attachment mutation at the
front of the web outbox. Later briefs and the final cloud refresh were blocked,
which let web and mobile views diverge. Object keys are now normalized while
original display filenames remain intact. Existing invalid queued uploads and
their queued copies are repaired durably before upload. Successful batches still
leave the outbox only after apply_changes succeeds. Failures back off from two
seconds to one minute; explicit retry bypasses that wait. Incoming snapshots can
refresh after a failed upload while the local outbox remains overlaid.

Validation: 43 web regression tests, web lint/extension checks, TypeScript and
production build passed. The dedicated-backend script
web/scripts/verify-attachment-sync.mjs reproduced the actual InvalidKey response,
uploaded a repaired PNG, applied its metadata and a following brief, then checked
both rows plus identical image bytes through a second signed-in client. Reverse
client-to-web readback passed. Only disposable fixture rows/files were created,
then cleaned up. No schema, policy, or mobile code changes were needed.

Existing user's browser outbox and actual phone convergence remain unverified.
Automatic approval review rejected a screenshot of Comet while an unrelated
tab was active. No browser transport workaround was used. The backend checks
used a separate disposable account and do not establish recovery of that user's
existing browser outbox.

Primary desktop release and latest browser evidence: [26 October release](web-priority-release.md).
