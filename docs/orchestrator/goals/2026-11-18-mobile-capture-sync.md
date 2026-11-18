# Goal

_Set 2026-11-17 · achieved 2026-11-18_

**Goal.** Mobile captures start syncing immediately without waiting for the notification, while preserving undo, draft recovery and offline behavior.

**In scope.** Brief `1d990f03-53cd-4c2e-a2e5-88adcad8fffc`: mobile capture entry points, outbox upload/undo handling, relevant regression checks and Android release.
**Not in this goal.** Other backlog items, desktop/Desk, phone-sharing coordination, UI redesign, database schema or infrastructure changes.

## Done when

### Works
- [x] New captures start syncing immediately. A final-APK plain drop reached the server in 428 ms. Earlier APK checks covered notes, pictures and project filing. Workspace checks and 300 tests passed.

### Looks
- [x] Capture and Undo retain the existing R21/R22 appearance. Compared the final dump screenshot and earlier Undo and filing evidence against the boards.

### Feels
- [x] Capture remains responsive with Undo available during sync. Verified covered and backgrounded Undo and a rapid double tap that reached the server once in 202 ms on the final APK.

### Holds up
- [x] Undo before and after upload, offline recovery, restart and rapid drops passed device or controller checks. Independent testing and re-audit found no blockers or major findings. The verification report records the local-storage failure limit.

### Shipped
- [x] ARM64 APK installed and shared, branch pushed, PR open, Brief and roadmap updated, and verification and handoff recorded. Release code `fd25f89`. [PR #40](https://github.com/MichalDakowicz/brief/pull/40)

Evidence and scope limits: [verification report](../../../docs_dev/mobile-drop-sync/verification.md).

## Changes

- 2026-11-17: goal and project setup approved in chat
