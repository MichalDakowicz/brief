# R02 undo toast acceptance

Reference: `design/mobile/R02-undo-toast.dc.html` and its interactive prototype.

## Implemented

- Pill matches the approved navigation row width (310 logical pixels), 8 pixels
  above its bottom owner. Actions have 32-pixel faces and 44-pixel touch targets.
- Undo, done, needs-you, failure and update variants use their specified glyphs,
  colors and actions. No extra close button. Project/PC/version names support
  mono text. Large text can wrap while actions stay at the right.
- Undo lasts 5 seconds, done 3 seconds, restored feedback 1 second. Countdown is
  linear. Waiting, failure and update notices persist until acted on or dismissed.
- One foreground entry and one backplate; new undo replaces older undo. Covered
  entries retain identity and remaining time. Account changes clear scoped UI.
- Touch/focus, overlays, backgrounding and screen-reader undo pause expiration.
  Long-press names actions without executing them; swipe sideways/down dismisses.
  Web Escape and native accessibility dismissal are supported. Reduced motion
  fades without entrance/exit translation; undo respects the haptics preference.
- New agent needs-you transitions and new brief questions enter the shared queue.
  Linked questions open their chat; standalone questions open the brief answer
  sheet. Initial account snapshots do not emit old-question banners. Notification
  settings include a separate desk-banners switch.
- Release notes hand off without consuming the update notice. Later is remembered
  locally for that version across provider/app restarts. Other versions can show.
  **User explicitly deferred the real release feed to R92 on 2026-10-25.**
- Quiet not-syncing chip includes its dashed mark and explanatory action.

## Verification

- 80 automated tests passed, including duplicate-action protection, undo feedback,
  queue overflow/replacement, covered timing, account cancellation, version Later
  restoration and question actions. Workspace typecheck/lint passed.
- Expo production web export and standalone arm64 release APK built successfully.
- Browser fixture exercises production components with synthetic data: Undo and
  restored text; Retry and success; queue backplate; new agent question to chat;
  release-note overlay with notice preserved; Later still suppresses the same
  version after reload; large text; keyboard focus and Escape.
- Real phone, fresh release APK: changed kind order and undid it; original order
  restored. Captured one-second restored feedback. Held Undo for 650 ms: label
  appeared, no mutation until a separate tap. Toast survived two back navigations
  and sat above the real Android keyboard. Desk-banners switch was present and
  enabled. No personal briefs created or removed; original kind order restored.
- Final native swipe test exposed Pressable overriding responder callbacks. The
  toast now uses a stable PanResponder on a View. Rebuilt/reinstalled APK: a
  sideways swipe removed the toast before expiry; the underlying change stayed.
  Restored the original kind order after the check.
- Filtered ReactNativeJS warnings / AndroidRuntime errors were empty during checks.
- Synthetic paired-PC and release states use the isolated browser fixture. No
  actual remote agent run or app update is claimed. Physical TalkBack/switch-user
  acceptance remains part of the cross-app accessibility matrix.

## Review status

Implementation and technical checks complete. User visually approved R02 on
2026-10-25. R03 is next; no R03 acceptance work was included in this unit.

Local ignored evidence: `artifacts/r02-state-comparison.png`,
`artifacts/r02-native-undo.png`, `artifacts/r02-native-restored.png`,
`artifacts/r02-native-hold.png`, `artifacts/r02-native-keyboard.png`,
`artifacts/mobile-r02-acceptance.apk`, and `artifacts/r02-*.log`.
