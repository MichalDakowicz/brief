# Mobile lifecycle and crash prompt — 24 October 2026

This unit advances R01–R03 and fixes the crash prompt requested during the
implementation task. The complete mobile checklist remains unfinished.

## Behavior

- Covered toasts retain their mounted instance and remaining countdown. App
  backgrounding, overlays and interrupted gestures pause rather than reset undo.
  Queue replacement, expiry, retry and repeated taps consume each action once.
  Clearing an account's UI leaves its held durable mutations recoverable.
- Display preferences now cover global overlays as well as screens. Undo respects
  the haptics preference. Confirmation uses the approved filled rose action;
  sign-out retains its separate red treatment. Confirmation dismisses the keyboard.
- Sheets honor requested initial browser focus, skip disabled/hidden controls,
  trap focus in the top sheet and restore it on dismissal. Native entrance starts
  from Modal.onShow, after the modal's view exists. Interrupted sheet/toast drags
  reset, including with reduced motion.
- Pushed pages restore their prior list scroll offset. Browser Back/Forward and
  in-app Back share route history; root/tab changes update the URL. History uses
  session-scoped keys and preserves original route instances for scroll recovery.
- Crash dismissal now persists a receipt for that source, signature, occurrence
  timestamp and count. Only newer events can prompt again. This intentionally
  supersedes R112's original “later asks again next start” behavior, at the user's
  request. Reports from older installations/builds stay local without claiming a
  new crash. Invalid evidence is ignored. Filing retains stable report IDs.
- Native crash capture records installation/build identity, version and dev/release
  metadata, installs its handler once per process, tolerates malformed prior data
  and always delegates to Android's previous fatal-error handler. JS reporting
  failures do not create new unhandled rejections.
- Crash presentation waits for foreground dump, hydrated data and an uncovered
  screen, with a cancellable 400 ms delay. It cannot reopen over another sheet
  from an abandoned timer.

## Checks

Workspace typecheck and lint, all 45 unit tests, production mobile web export and
ARM64 standalone release APK build passed. Thirteen new regressions cover toast
queue/time/account boundaries, browser history restoration and crash evidence,
build, session, receipt and count rules. Build tools retain upstream deprecation
warnings; this is not a claim of a warning-free toolchain.

`node scripts/navigation-review.mjs` serves the actual components against an
isolated in-memory DataContext at `http://localhost:8094/`. The added crash
repository is fixture-only and never sends reports or writes account data.
Browser checks verified preferred focus, disabled control skipping, Tab wrapping,
nested-sheet Escape/focus return, undo under a long confirmation, shared large
text and filled rose styling. A list restored offset 657 after Back, Forward
restored detail, and repeat root tap still scrolled to zero. Crash evidence
rendered, dismissal survived remount, and a newer occurrence displayed count 2.
The browser console had no captured warnings/errors. Screenshots used the app's
430 px content column; the browser viewport override did not take effect.

ADB initially had no device. When the phone reconnected idle on its launcher,
fresh standalone APKs were installed. Native checks verified:

- Sign-out confirmation rendered and Android Back kept the account signed in.
- A disposable capture's undo survived seven seconds with the app backgrounded.
  Undo removed the capture; it remained absent after process restart. The original
  selected project was restored. No report was filed or account signed out.
- The final build opened dump without a crash prompt or blocking backdrop on
  three consecutive force-stop/cold-start cycles. Signed-in state survived.
- Filtered ReactNativeJS/ReactNative warning/error and AndroidRuntime error logs
  for the checked Brief process were empty.

The final APK is `artifacts/mobile-foundation.apk` (development signing). Device
hierarchies, screenshots and build logs remain ignored under `artifacts/`.

## Still open

Physical TalkBack/switch access, system font/reduced-motion combinations, the full
nested-sheet/gesture matrix, offline/reconnect stress and host/push/update states
remain acceptance work. New crash eligibility/dismissal was exercised in unit
tests and the real-component fixture; no intentional fatal crash was induced on
the owner's phone. Complete R112 screenshot/log attachments and manual report
recovery remain outside this fix. No whole board or overall rewrite is accepted.
