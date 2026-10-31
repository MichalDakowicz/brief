# Desk navigation correction — 24 October 2026

The user identified that R01's offline dashed border had been implemented as an
SVG circle inside the desk button. Earlier lifecycle checks did not establish
visual acceptance. This follow-up corrects that specific mismatch and related
desk-state discrepancies found against the source board.

- Offline now uses the button's own 1 px dashed border in `#4A4F57`, with the dim
  `#6E737B` glyph. The inset dashed SVG circle is removed entirely.
- Selected unpaired desk keeps the dashed lime edge, selected graphite fill and
  white glyph. The four middle slots dim while desk is selected.
- Waiting counts appear on Chats, as drawn in R01, without an additional count on
  Desk. Selected-PC waiting information remains in its accessibility/status label.
- A disconnected PC's stale running records do not show a live arc. Online running
  uses the approved 28-unit arc in a 42 px viewport, with the 1.1 s rotation and
  static reduced-motion variant. Pressed surfaces use the reference colors.

The real-component browser fixture checked quiet, running, waiting, offline,
offline with stale running records, selected desk and selected unpaired states.
Computed offline styling was `1px dashed rgb(74, 79, 87)`, radius 27, with only
the glyph SVG and zero inner circles. Selected unpaired used the lime dashed edge,
white glyph and dimmed middle slots. Running used the approved SVG geometry;
waiting showed its count only on Chats. Captured browser warnings/errors were empty.

Typecheck, lint, all 55 tests and a fresh standalone ARM64 release build passed.
The APK was installed on the connected phone. Native screenshots confirmed the
outer dashed edge both on dump and on the selected/unpaired desk, together with
the dimmed middle slots. Filtered Brief-process ReactNativeJS/ReactNative warning/
error and AndroidRuntime error logs were empty. No records or PC pairing changed.

Phone data has no paired PC, so real online running/waiting states were checked
only with isolated browser fixtures; no host execution is claimed. Full R01
acceptance, haptics, assistive hardware and the complete visual matrix remain open.
Ignored evidence and APK: `artifacts/desk-nav-*.png`,
`artifacts/mobile-desk-nav.apk`. Production entry routing changes already in the
branch remain included in this installed build.
