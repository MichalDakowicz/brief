# R03 confirmation acceptance

References: `design/mobile/R03-confirm.dc.html` and its interactive prototype.

## Changes

- Dedicated ConfirmSheet uses the shared Sheet with R03 geometry: full phone
  width, 22-pixel top corners, 24-pixel padding, grabber, 17/600 title, 14-pixel
  secondary body, equal 52-pixel pills with a 10-pixel gap and 60% black backdrop.
- Keep has an outlined plate; drop/stop/discard are rose with dark ink; sign-out
  uses #E0203A and white ink. Pressed colors follow the prototype. Keyboard focus
  has a visible lime outline without clipping inside the scroll viewport. User
  requested no automatic Keep highlight: initial focus stays on Keep with no
  lime ring; navigating away and back with Tab displays the keyboard focus ring.
- Actual project brief count is included, including singular wording. Stop names
  the PC and run; multiple runs retain their count. Chat deletion explains its undo
  window. Project/shelf/folder consequences still match existing local cascade
  and database relationships; no database schema or remote mutation rules changed.
- Body supports mono count/run names. App Large explicitly stacks actions above
  Keep even with a smaller system font scale; larger system text also stacks.
- ConfirmationState settles each request once after its own sheet exits. Duplicate
  answers cannot change a decision; replacement cancels the old request; stale
  exit callbacks cannot settle the new one; provider disposal cancels pending work.
  Backdrop/Back/swipe lock Keep when dismissal starts.
- Entry moves through measured sheet height over 220 ms; exit takes 160 ms.
  Reduced motion fades without translation. Backdrop, Android Back, Escape and
  downward swipe keep. Web traps focus and returns it to the trigger; native
  enters with Keep focused. Confirmed drop still hands off to the R02 Undo queue.
- User requested explicit draft discard during this unit. New/existing chat
  composer options now expose discard draft. Confirmation dismisses keyboard;
  Keep preserves text; Discard clears text through the existing durable draft hook.
  Empty/sending drafts disable discard; stale/unmounted callbacks cannot clear a
  newer draft. Ordinary Back keeps the existing draft-persistence behavior.

## Verification

- 85 tests pass, including confirmation decisions, replacement/stale callbacks,
  disposal, project count/singular copy, and stop target/batch copy. Existing
  draft-storage, undo/cascade and toast tests also pass. Workspace typecheck/lint
  and production Expo web export pass.
- Browser production-component fixture: all five variants, equal buttons, 360px
  layout, large-text stack, Keep initial focus, Tab wrap, Escape keep/focus return,
  replacement cancellation, confirmed drop to Undo/restored feedback, and actual
  composer Keep/discard/empty guard. Reduced-motion fixture retains fade-only
  motion. No real account/agent/update actions were triggered.
- Android standalone release fixture uses separate package `app.brief.review` and
  production UI components with synthetic data. Phone's real Brief app was signed
  out; no sign-in, personal data creation/deletion, or actual agent stop/sign-out
  was performed. Review build settings were temporary and restored in finally.
- Native checks cover brief/project/stop/sign-out/draft sheets, Back/backdrop/Keep
  cancellation, confirmed project drop to Undo and restored synthetic state,
  grabber/title and body downward dismissal, real keyboard dismissal on composer
  confirmation, preserved text on Keep, cleared text on Discard, and disabled empty
  discard. Final native Large check passed with the phone's smaller system font
  scale: action is above Keep, both full width, and neither label is clipped.
- Native swipe testing exposed responder ownership gaps. Header owns its gesture;
  body touch-end fallback recognizes downward dismissal at scroll top without
  claiming button taps. First cancellation decision stays locked during exit.
- Filtered ReactNativeJS warnings and AndroidRuntime errors were empty during
  the exercised review flows. Physical TalkBack/switch-control and signed-in
  cross-device mutation acceptance remain part of the broader app matrix.

## Status

R03 implementation and technical verification complete. User approved appearance
on 2026-10-25 subject to removing the automatic Keep highlight. That adjustment
is implemented and browser-verified: initial outline 0px; after Tab navigation 2px.
R11 and later boards have not started their sequential acceptance pass.

Ignored local evidence: `artifacts/r03-state-comparison.png`,
`artifacts/r03-native-*.png`, `artifacts/r03-native-fixture.apk`,
`artifacts/mobile-r03-acceptance.apk`, and `artifacts/r03-*.log`.
