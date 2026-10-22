# Left off — 22 October 2026

Resume on branch `fix/mobile-audit-followup`. This is an unfinished R01 checkpoint,
not completion of the mobile audit. Read `CLAUDE.md` and
`design/mobile/IMPLEMENTATION-AUDIT.md` before continuing.

## Implemented in this checkpoint

- Explicit root-tab repeat taps request scroll-to-top without replacing the route.
  Tapping Projects from a project detail still returns to the project list; tapping
  Desk during pairing exits pairing. Page respects reduced motion for repeat scroll.
- Timed hold labels, desk status label, lime focus ring with a gap, and 140 ms
  action-icon crossfade. The reference calls for a morph; exact visual equivalence
  of this crossfade has not been accepted.
- Desk action opens a new chat with a paired PC and pairing when none exists.
  Chats shows an amber waiting count instead of only a dot.
- Added four navigation reducer regression tests.
- Added the user's branch rule: never create `codex/` branches; use normal
  `feat/`, `fix/`, `chore/`, or `docs/` names.

## Verification and limitations

- Final working-tree checks after the badge/Desk adjustment: typecheck, lint, and
  all 35 tests passed. See the excluded-work note below for cross-machine test counts.
- Production web export passed. A standalone ARM64 Android release build passed
  using the existing local generated Gradle override that packages minified source
  JavaScript for Hermes (Windows blocks the bundled Hermes compiler). This local
  override and the APK are not committed. Rebuild on the destination machine.
- No native acceptance for this checkpoint. ADB initially listed the phone, then
  listed no devices after interruption. Nothing was installed during this follow-up.
- R01 was opened in the browser and its behavior/access requirements reviewed.
  Interactive fixture verification is **unfinished**: direct Metro runBuild chose
  native safe-area modules; Expo export:embed fixed that, but the custom resolver
  did not replace the production DataProvider, leaving `DataProvider missing`.
  Do not count either failed fixture as UI evidence.
- No PR or merge: repository agreement requires actual APK/device checks first.

## Next steps

1. Recreate an isolated browser fixture using the real Navigation, Page and
   NavIslands with an in-memory DataProvider. The prior R32 fixture used a scratch
   copy of `mobile/src` with DataProvider replaced in that copy, avoiding resolver
   interception. Scratch files under `.tmp/` are local only.
2. Exercise repeat-tap scroll on all five roots, Projects detail-to-root, pairing
   exit, hold-label placement/expiry, keyboard focus, action flips and reduced
   motion. Confirm hold release does not also trigger the tab/action. Check desktop
   pointer focus versus keyboard focus; this remains unverified.
3. Compare Chats waiting count, desk states, glyph transitions, font scaling and
   keyboard hide/restore against R01. Fix anything the checks expose.
4. Build and install a fresh standalone APK on an available Android device; use
   accessibility hierarchy and screenshots, and inspect Brief error logs. Preserve
   account data. Do not mark R01 complete based on tests/builds alone.
5. Update the R01 repair ledger with actual evidence, then continue R02/R03 and auth
   acceptance in audit order. Host runtime, credentials/legal destinations and MCP
   deferral remain real constraints; do not fabricate their states.

## Existing work deliberately excluded

The starting checkout already had uncommitted capture formatting/native editor,
folder layout/motion, MarkdownText and audit-formatting edits. Those are preserved
locally and are **not part of this commit or push**. They will not be available on
another machine unless their owner checkpoints them separately. In particular:

- `mobile/modules/brief-system/` native capture formatting and bridge changes;
- capture inputs, DumpScreen, CaptureMeasureText and FormattingButtons;
- project folder/grid components and useFolderPresence;
- `mobile/src/lib/captureFormatting.ts`, `tests/capture-formatting.test.mjs`;
- `mobile/src/ui/MarkdownText.tsx` and existing audit formatting.

This branch starts at `1cf8e24`, the existing R32 project-view commit. It includes
that ancestry; do not merge it as a fully accepted rewrite. The destination
checkout may have fewer tests than the original working tree because the excluded
capture-formatting tests are still local.
