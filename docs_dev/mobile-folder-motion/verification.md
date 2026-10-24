# R31 folder motion — 24 October 2026

Source: `design/mobile/R31-projects.dc.html`, with the selected W304 A folder
construction. The user explicitly asked to retain the resulting open/close motion.

## Change

- The folder front drops from 48% to 40%. Its project sheets lift, fly into their
  cells and grow into full tiles, staggered by 70 ms. Closing returns those tiles
  to the folder before restoring its sheet previews and front.
- Following tiles slide into their new cells. Closed children occupy no grid
  slots. Measured row heights support wrapping names and the two-column layout.
- A neutral loop draws around each open group, including a group starting in the
  middle of a row. Independent groups can remain open together.
- Interrupted transitions stop before reversing. Folder hit areas stay above
  flying tiles, preventing a repeated folder tap from opening a passing project.
- Reduced motion applies the final state immediately. Hidden project actions are
  disabled and excluded from the native accessibility tree.

## Verification

- Workspace typecheck and lint pass without warnings; all 67 tests pass. Two new
  layout tests cover mid-row insertion, independent folders, closing without empty
  slots, measured large-text rows and sheet origins.
- Production Expo web export passes. The isolated production-component fixture
  (`node scripts/navigation-review.mjs --folders`) covers mid-row expansion,
  repeated reversals and two columns. `?motion=reduce` checks immediate settling
  without changing OS settings. Browser warnings/errors were empty.
- Built and installed the current standalone ARM64 release APK on the attached
  Nothing A059P. Recorded open/close of a seven-project folder; inspected sampled
  frames for the lift, stagger, flight, growth, return and following-tile movement.
- On the final APK, three quick taps kept the projects shelf visible and ended
  with the folder closed. A subsequent full close/open recording confirmed both
  final accessibility states. No project data was changed during these checks.
- Filtered ReactNativeJS warnings and AndroidRuntime errors were empty. APK,
  recording, screenshots and device hierarchies remain ignored in `artifacts/`.

## Boundaries

This completes the folder-motion subtask, not full R31 acceptance. Shelf editing,
artwork, all project menus, large-text accessibility on a physical device and the
remaining mobile checklist still require their own acceptance evidence.
