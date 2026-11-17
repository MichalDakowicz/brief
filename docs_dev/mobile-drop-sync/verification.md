# Immediate mobile capture sync

Brief: `1d990f03-53cd-4c2e-a2e5-88adcad8fffc`.

## Scope

Start capture uploads without waiting for the undo toast. Preserve undo before and
after upload, durable offline/restart recovery, draft recovery and rapid-drop
safety. Cover the main dump, project dump, quick capture and incoming shares.
Existing destructive actions retain their delayed undo semantics. No database,
infrastructure, web UI or mobile appearance changes are planned.

## Baseline

At `1c6f92d`, workspace typecheck and lint, root/web/MCP tests, mobile web export
and web production build pass. The Android phone is connected, and the current
standalone installation opens the existing account and capture screen.

The capture entry points use `DataProvider.defer`, which persists held mutations.
Only the undo toast's commit releases those mutations. Its five-second timer pauses
when covered or backgrounded, making upload wait for a presentation lifecycle.

On first opening the existing installation, a previously queued error toast
contained a large API response body. Dismissing it and restarting Brief cleared
it; it did not recur after the refreshed screen settled. Evidence is retained
locally, without copying account data into this report.

Ignored visual references: `.tmp/mobile-drop-sync/baseline-clean.png` and its
bounded UI hierarchy. Relevant design boards: `design/mobile/R21-dump-field.dc.html`
and `design/mobile/R22-file-it.dc.html`.

## Implementation and automated checks

Capture entry points now request immediate upload. The serialized durable outbox
stores attempted creates and acknowledged undo receipts separately from pending
uploads. Undo of an attempted capture queues a compensating delete after its
retry-safe create. Acknowledged receipts do not overlay later data or count as
pending uploads. Closing the toast removes its receipt independently of upload.

An unrelated delayed destructive action cannot block a new capture or its undo.
Captured parent deletion removes its children; uploaded picture cleanup waits for
row deletion, checks remaining references and retains failed cleanup for retry.
The UI markup/styles and existing destructive-action undo window are unchanged.

Independent checks pass: workspace typecheck and lint; 129 root, 156 web and four
MCP tests (289 total); mobile web export and web production build. Nineteen focused
controller cases exercise actual serialized persistence/flush code with delayed
uploads/replies/cache writes, lost replies, failed persistence, offline/restart,
multi-project capture, attachment cleanup, rapid drops and account disposal.

The standalone ARM64 release build passes. Its packaged JavaScript matches the
generated bundle SHA-256:
`10319EE7F5AD47BF22C00ABBB544422F0D7F2DFA46846E65092529E93C0D3B9F`.
The fresh build is installed for independent device verification. Ignored artifact:
`artifacts/brief-mobile-drop-sync.apk`; build log:
`.tmp/mobile-drop-sync/android-build.log`.

## Verification in progress

Native acceptance testing and gap audit are still required before this task is
accepted. Native offline testing is authorized for this run with restoration of
the phone's original Wi-Fi/mobile-data settings.

First device observation: a text capture reached the backend 475 ms after tapping
Drop; the undo control was still present at 4871 ms. Tapping undo after arrival
removed the backend row and the native Lately entry. The Brief-only warning/error
log was empty. Ignored evidence: `.tmp/mobile-drop-sync/timing.txt`,
`plain-toast-uploaded.png`, `plain-toast.xml`, `plain-undone.png`, `plain-after.xml`
and `plain-after.log` in that directory.

A multiline draft retained text, two notes, project and kind through process
restart, then saved as exactly one brief and two note rows. A separate capture
arrived in 483 ms; restarting during its undo window restored the receipt, and
undo removed the server row. Evidence: `draft-recovered.png`, `notes-saved.xml`,
`restart-receipt.png`, `restart-undone.xml` and empty `restart-pass.log`.

With Wi-Fi and mobile data temporarily disabled, an offline capture remained
queued through restart and absent from the backend. Restoring connectivity
uploaded exactly one copy. The offline error toast covered the undo toast;
dismissing it revealed undo, which removed the uploaded row. Both network
settings were restored to their original enabled states. Evidence:
`original-network.json`, `offline-dropped.png`, `offline-restart.png`,
`reconnect-reveal-undo.png`, `reconnect-undone.xml`; filtered logs were empty.

## Test fix round 1

Two major findings prevent acceptance of the first APK:

1. A capture whose create is permanently rejected can become impossible to undo:
   its attempted create is replayed before the inverse and fails again. The fix
   must distinguish definite server rejection from uncertain delivery and must
   not require an undone picture upload to succeed before cancellation settles.
2. Quick capture can reopen already-submitted text. Its state update clears the
   draft in memory immediately before closing the sheet, but unmount can prevent
   the persistence effect. Completion must be durable before close and preserve
   any newer edits. Evidence: `quick3-typed.xml`, `quick3-toast.xml`,
   `quick3-reopen.xml`.

The revised client cancels queued capture uploads and child writes on undo.
It retains a durable compensating delete and picture cleanup when a request
may have reached the backend. For an uncertain create, each parent-only
insert and delete share a transaction. This orders the inverse against an
earlier transaction already contending for the same ID. It cannot impose
ordering on a request that reaches the backend after the inverse commits.

Quick capture persists completion before closing its sheet, with draft writes
serialized so a later edit can survive. Project-page capture now also opts in
to immediate sync. The revised tree passes workspace typecheck and lint, 135
root tests, 156 web tests, four MCP tests and both web builds.

The rebuilt standalone ARM64 APK installed successfully. APK SHA-256 is
`35C8C5DFE2A005D8843F342FE65623AB8D27B4A41D66E5CE8A135D55B8805129`.
Packaged JavaScript matches the Gradle output at SHA-256
`7E55192B0D66CB4C8C877333A3630C2DC927D751BDFEDB159037B61675B1CB77`.
On the rebuilt APK, quick capture saved exactly one server row and reopened
with an empty draft. Inline project capture reached the backend in 526 ms
from tapping Drop with undo still visible. The Brief warning/error logs for
both cases were empty. Evidence: `quick-reopen.xml`, `project-toast.png`,
`project-toast.xml`, `project-pass.log` and `final-timing.txt` in
`.tmp/mobile-drop-sync/`. The phone disconnected during the picture picker
test. Remaining device cases, fixture cleanup and audit await reconnection.
