# Shell continuation verification — 22 October 2026

This completes the actionable navigation handoff and extends verification into
R02/R03 and auth. It does not accept the entire mobile rewrite. The remaining
board states in `design/mobile/IMPLEMENTATION-AUDIT.md` still apply.

## Reproduction

Run `node scripts/navigation-review.mjs` from the repository root, then open
`http://localhost:8094/`. The committed fixture uses the actual `Navigation`,
`Page`, `NavIslands`, `UIProvider` and `Sheet`, with the exported `DataContext`
supplying an in-memory snapshot. It neither signs in nor writes server data.
It does not change the production entry point or replace module resolution.
`--build-only` builds without starting the loopback-only server. Fixture sources
are covered by the workspace TypeScript check.

`/?motion=reduce` forces the accessibility API's initial reduced-motion response
inside this isolated entry. This exercises application branches; it is not
evidence that Android system settings or assistive hardware were tested.

## Verified browser behavior

| Check | Observation |
| --- | --- |
| Repeat tap on all five roots | Long lists moved from scroll offsets 720/1440 back to 0; the request counter incremented without replacing the root route. |
| Project detail / pairing | Projects returned from detail to its root. Desk exited pairing instead of treating it as a repeat tap. |
| Held tab | A 700 ms hold showed the slot label; releasing did not select the tab. The label expired. |
| Pointer / keyboard focus | Pointer selection had no extra focus ring. Tab focus showed a 2 px lime ring separated by a 2 px gap. |
| Mode / sort flips | Normal/raw and all three inbox sorts changed their approved glyphs and labels without console errors. Mode/sort flips now interpolate strokes over 140 ms. Contextual route changes retain a crossfade. |
| Live states | Two waiting chats produced an amber count on Chats and Desk; running, unread, unpaired, offline and sync-error fixtures selected the expected states. These are synthetic UI checks, not working host runs. |
| Text preference | Large app text increased glyphs to 22.4 px while slots remained 42 and the middle island remained 180 px wide. |
| Reduced motion | Forced preference produced immediate repeat-tap scrolling and static running state. |
| Composer owner | Islands moved out, left the accessibility tree and acquired `tabindex=-1`; closing the composer restored them. |
| Confirmation | Keep received initial browser focus; Tab/Shift-Tab wrapped inside the panel, Escape kept the item, and focus returned to the trigger. Confirm and cancel waited for the exit animation. |
| Toasts under a modal | An undo survived a modal held open longer than six seconds, then could be used after dismissal. |
| Toast action hold | Holding Undo showed its label without invoking it; tapping then restored the fixture. |
| Email form | Invalid email kept sign-in disabled; Return advanced email focus to password. Password visibility and recovery entry worked. No recovery mail was sent. |

## Packaged Android checks

The ARM64 standalone release APK was built from the changed sources with the
existing local Gradle project, installed with `adb install -r`, and exercised on
the connected Android phone. Expo Go and Metro were not used. Rebuilds followed
runtime source changes; account data was preserved.

- Verified project detail to Projects, inbox newest/oldest/type cycling, signed-in
  restart, and capture keyboard hiding/restoring the islands.
- Created disposable `Brief verification 20261022 …` captures for persistence
  checks. Capture, archive and filing undo were visible before process stop,
  offered again after restart and successfully invoked. Capture undo removed the
  new brief; archive and filing undo restored the original visible item/project.
- Native Back kept the disposable brief. Device testing exposed an unresponsive
  grabber: its negative child margin put the drawn handle outside its parent's
  touch bounds. Moving that margin to the responder and capturing the header's
  gesture fixed native swipe-to-keep. Final swipe removed the confirmation while
  preserving the brief.
- Deletion undo also survived process restart and restored the disposable brief.
  Final cleanup removed both temporary captures; a read-only server query confirmed
  neither exact test text remained.
- Final Brief-process ReactNativeJS warning/error and AndroidRuntime error logs
  were empty. General Android startup logs still contain framework generated-setter
  and Expo metadata warnings; they are not reported as an entirely warning-free
  Android runtime.
- A stored crash sheet revealed a separate issue: a toast could count down behind
  a native modal. Shared overlay registration now pauses and hides it while any
  sheet covers the app. The preserved crash record has a different R8 mapping ID
  from the new APK and predates this continuation. It was not filed as new data.

## Automated and integration checks

- Strict TypeScript and lint passed, including the reusable fixture.
- All 32 tests passed: the original 29 plus three durable-undo regressions for
  restart serialization, dependent child edits and unaffected later work.
- Production web export and standalone Android release builds passed.
- `scripts/verify-api.mjs` passed live email login, account bootstrap, atomic
  writes/rollback, two-account ownership, answers/history, folder/shelf moves,
  pairing, private storage and approved single-use device sign-in. It ended with
  `verification fixtures removed`.

## Acceptance still open

Physical TalkBack/hardware-keyboard behavior, OS font scaling/reduced motion,
offline/reconnect stress, push/update/haptic states, all nested-sheet combinations
and the remaining auth matrix have not been accepted. Real host-running/waiting
states require a Brief host. SMTP, legal destinations and host setup remain
external prerequisites; MCP implementation remains deferred. No mock state is
presented as a working backend, and no other board is marked complete.

Local APKs, screenshots, hierarchies and logs live in ignored `artifacts/` only.
Phone screenshots contain account content and are intentionally not committed.
