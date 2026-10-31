# Mobile launch and external entry — 24 October 2026

This continues the implementation checklist after merged PR #10. R11–R13 are
not board-complete; this unit fixes launch timing and external destination handoff.

## Changes

- A single entry provider lives above the signed-in/signed-out UI boundary. It
  collects initial/live Brief links and initial/live notification responses. Pending
  targets and bounded notification receipts persist in the local durable store.
  No auth callback codes, notification bodies or credentials are saved there.
- Explicit routes support quick capture, inbox, brief, question, chat and project.
  Parsing rejects other schemes, malformed IDs, credentials and extra path segments.
  Notification question IDs route to the shared answer sheet; chat IDs retain chat
  context. Legacy briefId notifications still work. New local question notifications
  carry questionId and userId. Account-tagged responses wait for that account.
- Startup home preferences resolve before external navigation consumes its target.
  Question links wait for data hydration; uncached questions stay pending while
  offline, and a successful sync can identify removed questions. Storage failure
  leaves the target pending with a retryable error. A late acknowledgement cannot
  erase a newer tap, and acknowledged notifications do not reopen on the next start.
- Launch waits for initial entry/share inspection before animating. Notification,
  shared-in and quick-capture entries bypass animation. Restored signed-in sessions
  use the reviewed 800 ms path after asynchronous session restoration; the previous
  mount-time short-path flag was always false before auth resolved.
- Share hydration failure no longer leaves startup waiting forever. Pending shares
  still survive sign-in/process restart with their original text. Auth exchange and
  provider configuration are unchanged.
- New question destinations can reopen answers on an already-mounted brief. New
  destinations replace quick capture. Native keyboard/layout interruption can no
  longer leave a half-dismissed sheet waiting forever for a successful animation
  completion callback.

## Reviewed launch fixture note

R11's notification and shared-in fixtures deliberately have **no launch animation**:
notification goes to its destination, and shared-in entry opens capture over dump.
Quick tile/widget capture and pending external targets follow the same bypass.
Reduced motion uses its 200 ms path; ordinary restored launch uses 800 ms. Full
first/signed-out entry retains the approved timeline. The static fixture boards
must not be interpreted as missing animations to add to these bypass paths.

## Verification

Workspace typecheck/lint, 55 tests, production web export and final ARM64 standalone
APK build passed. Ten new tests cover exact URL/notification contracts, question
mapping, restart persistence, duplicate responses, serial-write races, failed
storage, invalid saved state, repeat URL delivery and all launch durations.

Fresh standalone APK installed on the connected phone; no Expo Go/Metro used.
Native checks observed:

- Cold `brief://inbox` opened inbox; cold `brief://capture` opened focused quick dump.
- Warm capture and repeated capture opened quick dump. Back dismissed it after the
  keyboard, with no leftover sheet. A later inbox link replaced quick capture.
- A nonexistent well-formed chat link opened the real “this chat is gone” state;
  Back returned. A malformed chat ID kept the current inbox.
- Android SEND with disposable text opened the actual share sheet with exact text.
  Force-stop and ordinary launcher restart restored that pending share. Filing then
  undo removed the disposable fixture; a subsequent cold start showed dump with no
  share fixture or crash/backdrop. No original capture was changed.
- Final filtered Brief-process ReactNativeJS/ReactNative warnings/errors and
  AndroidRuntime errors were empty. Toolchain deprecation warnings remain.

APK: ignored `artifacts/mobile-entry-routing.apk`. Device hierarchies and build logs
remain ignored under `artifacts/`. No account was signed out or report filed.

## Remaining acceptance

Real OS notification taps and push delivery, signed-out provider callbacks with
pending entry, offline fresh-install session restoration, physical scanner/recovery,
pixel/timeline video comparison and the full accessibility matrix still need their
own device evidence. Notification deduplication/restart and signed-in boundary
behavior were covered by pure local tests, not claimed as full push acceptance.
Complete destination/session restoration and all other checklist items remain open.
