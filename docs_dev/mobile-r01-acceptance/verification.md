# R01 navigation acceptance — 24 October 2026

R01 is the current single-board completion unit. No R02 implementation work was
started during this pass. The user asked to finish boards in order, and reviewed
the six-state comparison. Final correction: **selected unpaired Desk glyph is grey**,
matching the prototype; the earlier white-glyph reply was explicitly withdrawn.

## Acceptance checks

- [x] Geometry: 54 px action/desk/middle height, 42 px middle slots, 5 px padding,
  2 px slot gaps, 186 px middle width, 8 px island gaps and 12 px safe-area clearance.
  Marker moves 44 px between slots. Approved glyph paths remain in use.
- [x] Routes/actions: dump mode toggle, project creation, inbox sort cycle, new
  chat and unpaired PC action; detail action becomes Back. Pushed briefs retain
  the originating root selection, including Inbox and Dump. Project details keep
  Projects selected. Repeated selected-tab taps request list scroll-to-top.
- [x] Activity rendering: quiet, running arc, waiting count on Chats, unread dot,
  offline dashed outer border, selected/dimmed Desk and no-PC state. Stale offline
  runs do not animate. Unread indicator requires a completed unread debrief.
- [x] Motion: marker 180 ms, glyph flip 140 ms, island hide/show 220 ms, live arc
  1.1 s, waiting pulse 1.6 s, feedback 1.4 s. Reduced-motion fixture checks final
  selection/route states without enabling animated motion.
- [x] Hold-name feedback does not activate the held tab. Action exposes raw-mode
  pressed state; tabs expose selected state and contextual activity labels. Hidden
  navigation is excluded from pointer/accessibility interaction.
- [x] Browser comparison against the R01 prototype for six activity states, exact
  DOM geometry measurement, hold-label behavior and reduced-motion pushed-brief
  selection. Captured browser warning/error logs were empty.
- [x] Fresh standalone release APK installed on Nothing A059P. Dump mode and inbox
  sort survived force-stop/restart; original values were restored afterwards.
  Keyboard hides islands and dismissal restores them. Opening a brief from Dump
  keeps Dump selected; Android Back returns to Dump. Grey selected unpaired Desk
  verified in the final installed APK. No records or pairing state were changed.
- [x] Workspace typecheck/lint, all 77 tests, production Expo web export and release
  APK build pass. Navigation regression covers originating roots through pushed
  briefs and project-to-brief routes. Filtered app warning/error logs were empty.

Evidence remains ignored in `artifacts/`: `r01-state-comparison.png`,
`r01-grey-phone.png`, `mobile-r01-acceptance.apk`, build/test logs and hierarchies.

## Scope of completion

R01 navigation component and route behavior are complete for this implementation
unit. Online/waiting PC visuals were exercised with the production component's
isolated data fixture; actual host pairing/execution and push delivery belong to
R81/R82 and external-entry acceptance. Physical TalkBack/switch hardware and the
full application accessibility matrix remain in the cross-cutting acceptance list.
This does not mark shared foundations, later boards, or the whole rewrite complete.
