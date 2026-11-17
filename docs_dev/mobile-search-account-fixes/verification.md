# Search labels, account totals and project keys — 2026-11-12

Brief entries: `e279dd53`, `3362623d`, `30bbde3b`.

- Mobile search rows announce `archive` for archived briefs, matching their visible
  status instead of announcing the underlying open/done state.
- Account totals exclude archived briefs from both the brief count and open count,
  matching the settings index. The separate archive total remains visible.
- Web project overview no longer has the same explicit key as its sibling brief
  selection. The project route already remounts by ID, so the redundant key was
  unnecessary. The collision applied to live data as well as the preview fixture.

## Validation

- All 107 repository tests and 151 web tests pass. The installer tests require
  unsandboxed temporary-directory/Git access; their sandbox permission failures
  disappeared on the authorized rerun.
- Mobile and web typecheck and lint pass. Both production builds pass.
- Fresh standalone ARM64 release APK built through local Gradle and installed with
  `adb install -r` on the connected Android phone; no Expo runtime was used.
- Scoped search found existing archived QA fixtures. UI Automator captured labels
  ending in `archive` alongside visible `archive` status text. This was repeated
  on the final APK containing both fixes.
- Before the account fix, the index showed 810 briefs and 285 open while account
  showed 842 briefs and 314 open. The final APK shows 810 briefs and 285 open on
  both screens, plus 32 archived separately.
- No live briefs were edited for these checks. Screenshots and hierarchies are in
  ignored `.tmp/brief-more/`. APK: `artifacts/brief-small-fixes.apk`.
- The final Brief process had no ReactNativeJS warnings or AndroidRuntime errors.
- Web validation covers the source key collision and automated checks. A further
  browser check could not run because the browser window was minimized.

## Release

Web deployed with `npm run deploy:web` to https://debriefit.web.app. Served HTML
and project JavaScript SHA-256 hashes match the local production build. The final
mobile APK is installed on the phone and available as the local artifact above.

The branch is stacked on `fix/web-brief-titles-and-counts` (PR #32), preserving the
existing review stack and previously deployed changes.
