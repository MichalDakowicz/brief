# Capture attachment drafts — 26 October 2026

W201 follow-up. Attachment draft files use the existing account/project-scoped IndexedDB record. Restoring a draft now replays edits made while storage opens, preserving existing attachments when another file arrives early. Initial quick-capture files merge with the saved draft. Removing a visible incoming file uses identity so it cannot remove an unseen restored file at the same index.

Submission waits for restoration; a failed read retains pending edits and permits retry on the next drop attempt. Writes are serialized so a slow earlier write cannot resurrect files after the draft is cleared. Successful submission waits for pending draft writes before closing compact capture. Storage failures are reported through the existing error UI.

## Verification

- Eight regression tests cover delayed reads, incoming files, early removal/clear, repeat restoration, ordered writes, read retry and write failure recovery.
- Local in-app browser at `/dump?preview=design`: attached `web/tests/draft-files.test.ts` without submitting, reloaded and saw the restored file; submitted a file-only brief, undid it, reloaded and waited for the restored attachment control; removed the file and reloaded. No console errors observed.
- [Restored attachment after undo and reload](screenshots/capture-draft-restored.jpg).
- Web tests, production build/TypeScript and web lint/extension checks pass.

Full W201 acceptance remains open. Shared attachment edit coordination is covered by the follow-up below. Cross-view submission deduplication, storage quota/crash recovery, cross-device original/crop recovery and complete keyboard/motion acceptance remain separate work. Verification used the local design fixture, not authenticated production sync. No deployment performed.

## Picture crop persistence

Capture drafts now store each file alongside its original picture and crop metadata. Legacy bare-File drafts remain readable. Repeated crops use the first original, preserving image quality and access to the full frame. Metadata records normalized coordinates relative to the rotated original, rotation in quarter turns and the chosen ratio. Reopening the crop restores those controls instead of starting with a full-frame crop of the previous output.

Submission carries the original and crop metadata into attachment persistence. The original and crop record are durable before the attachment mutation enters the outbox. Brief cover replacements use the same path. Failed original/coordinate writes leave the previous attachment metadata intact, and the crop dialog waits for the replacement before closing. Each attachment retains its own crop record, so undo restores the prior crop without reinterpreting coordinates. Invalid stored crop metadata falls back to the full original. If the original is unavailable, its coordinates are not applied to the cropped output.

Verification on the local design fixture, 1280 × 720:

- Picked `mobile/assets/mark.png`, rotated right, chose 16:9 and nudged the frame. After draft reload, reopening crop restored the exact frame (`left: 0%; top: 22.075%; width: 100%; height: 56.25%`) and ratio, with the full 1024 × 1024 original.
- Submitted the cropped picture as a file-only brief. Its cover crop opened with the same frame and ratio.
- Changed to 4:3 and nudged the frame. Replacement plus reload restored `left: 0%; top: 12.7%; width: 100%; height: 75%` and the original source dimensions.
- Changed to square, saved, then undid the replacement. Reopening crop restored the prior 4:3 frame exactly. [Screenshot](screenshots/capture-crop-restored.jpg).
- No browser console errors observed. Disposable brief removed through confirmation after verification.
- Eight additional regression tests cover legacy drafts, repeated crops, reload recovery, absent originals, corrupt coordinates, persistence ordering and storage failures. All 73 web tests, production build/TypeScript and web lint/extension checks pass.

Originals and crop metadata remain local IndexedDB records; cross-device recovery is not implemented. Cloud attachment rows and database schema are unchanged. Full visual, keyboard, motion and viewport acceptance remains open; this follow-up establishes functional persistence only. No deployment performed.

## Shared attachment drafts

Attachment drafts now use stable entry IDs and revisions inside a versioned local record. Changes apply through an atomic IndexedDB read/write transaction instead of replacing an entire stale array. Concurrent additions are merged. Removals target the observed entry/revision; a crop started before another view changes or removes its source reports a conflict instead of overwriting or resurrecting it. Legacy arrays migrate on the next edit. Corrupt envelopes are reported without overwriting storage.

BroadcastChannel notifications refresh other tabs; a local event refreshes other panes in the same document. Focus and visibility changes trigger readback as a fallback. Late reads cannot overwrite newer local commits. Failed storage writes keep optimistic edits for retry; failed crop/removal operations report once. Capture undo adds saved files to the current draft, preserving later additions. Successful capture/chat sends remove only the files included in that send. Chat send controls wait for attachment restoration.

Verification on the local design fixture, observed viewport 1280 × 720:

- Opened two tabs with the same dump draft. Concurrently picked `draft-files.test.ts` and `picture-crop.test.ts`; both tabs displayed both files without reload.
- Removed one file in one tab; it disappeared in the other and stayed absent after reload.
- Opened the same dump in two split panes. Adding a file to one pane updated both. [Screenshot](screenshots/capture-draft-shared-panes.jpg).
- Opened an image crop in one tab, removed the picture in the other, then attempted to save the stale crop. The picture remained removed and exactly one conflict notice appeared. [Screenshot](screenshots/capture-draft-conflict.jpg).
- Submitted an attachment-only capture with Enter, undid within the five-second toast window, then reloaded. The restored attachment remained present. [Screenshot](screenshots/capture-shared-draft-undo.jpg).
- All 78 web tests pass, including 13 draft coordination regressions covering delayed reads/writes, stale edits, concurrent additions, targeted clear/undo, retry, corrupt records and preservation of independent edits after a conflict. Production build/TypeScript and web lint/extension checks pass.

This completes local attachment edit coordination only. Simultaneous submissions from different views still require shared capture IDs/receipt deduplication. Text drafts retain their existing behavior. Chat attachment coordination shares this hook; real desktop-host delivery was not tested. Cross-device recovery and full W201 visual/keyboard/motion acceptance remain open. No deployment performed.
