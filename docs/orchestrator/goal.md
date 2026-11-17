# Goal

_Set 2026-11-17 · status: blocked_

**Goal.** Mobile captures start syncing immediately without waiting for the notification, while preserving undo, draft recovery and offline behavior.

**In scope.** Brief `1d990f03-53cd-4c2e-a2e5-88adcad8fffc`: mobile capture entry points, outbox upload/undo handling, relevant regression checks and Android release.
**Not in this goal.** Other backlog items, desktop/Desk, phone-sharing coordination, UI redesign, database schema or infrastructure changes.

## Done when

### Works
- [ ] New captures start syncing immediately; plain text, notes, pictures and project filing work from a fresh APK · proof: timed native capture/backend observations and green checks

### Looks
- [ ] Capture and undo retain the existing R21/R22 appearance · proof: screenshots compared with the final boards

### Feels
- [ ] Capture remains responsive and undo stays usable while upload is underway · proof: native interaction pass including rapid drops and covered/backgrounded toast

### Holds up
- [ ] Undo before/after upload, offline recovery, restart and rapid drops preserve data without duplicates; independent testing and audit have no blocker or major findings · proof: regression tests, fresh APK checks and audit report

### Shipped
- [ ] Installable APK delivered, branch pushed, PR open, Brief and roadmap updated, verification and handoff saved · proof: release artifact, PR URL and tracking records

## Blocked on

- ADB lost the phone during the picture test. Reconnect and unlock it if needed to finish device acceptance and QA fixture cleanup. The gap audit and release follow that pass. See `handoff.md` for the exact test checkpoint.

## Changes

- 2026-11-17: goal and project setup approved in chat
