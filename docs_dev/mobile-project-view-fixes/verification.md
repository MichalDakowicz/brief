# Mobile project grouping — 2026-11-12

Brief entries: `9e588bfb` (grouping) and `cf7c5379` (existing monorepo verification).

Kind and day views now group only active briefs, including unread debriefs. Done,
parked and archived briefs use the existing finished section and its saved
expand/collapse state. Their counts no longer inflate active kind or day groups.
The finished icon is retained across all views. State view keeps its existing
behavior. Regression tests cover unread debriefs, archived open briefs, distinct
membership and finished-only filters.

## Verification and release

- All workspace lint and typecheck commands pass.
- 109 root tests, 151 web tests and four MCP tests pass (264 total).
- Fresh standalone ARM64 release APK built with local Gradle and installed with
  `adb install -r` on the connected Android phone. No Expo runtime was used.
- Kind view showed 25 active ideas and a separate collapsed finished section with
  105 briefs: 98 done, one parked and six archived. Expanding it exposed the done
  subgroup. Day view kept dated active groups separate; a done-only filter showed
  the finished section with 98 done records and no active date groups.
- Restored the original state view, cleared the test filter and restored finished
  to collapsed. No brief contents or statuses were changed by the phone checks.
- No ReactNativeJS warnings or AndroidRuntime errors from the Brief process.
- Installable APK: ignored `artifacts/brief-project-view-fixes.apk`. Hierarchies and
  runtime output: ignored `.tmp/brief-more/`. Build log:
  `artifacts/mobile-project-views-build.log`.

The existing monorepo resolves five workspaces: `@brief/mcp`, `@brief/mobile`,
`@brief/web`, `@brief/core` and `@brief/ui`. Prior baseline and release evidence,
the passing checks above and the already shared components confirm the conversion.
The broader component and visual migration remains open under `9cd45a8c`.

The missing mobile opening-view setting (`81396739`) is awaiting a choice in Brief
about default-versus-saved-view precedence. No inferred answer was applied.

This batch changes mobile code only. The APK is installed on the phone. The branch
is stacked on `fix/mobile-search-and-account-counts` (PR #33) to preserve the
existing review stack and previously released changes.
