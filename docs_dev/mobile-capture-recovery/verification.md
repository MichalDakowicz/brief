# Capture recovery continuation — 24 October 2026

## Change

- Serialize draft writes per account/key so an older, slow photo write cannot
  replace newer text or selections. Reopening waits for queued writes. Failed
  writes offer retry; stale retries cannot overwrite a newer draft.
- Merge saved drafts with current defaults and validate their top-level field
  types. Unreadable drafts produce a recovery error instead of silently replacing
  the user's input.
- Persist manual kind selection for project and quick capture. A changed default
  kind applies only to an empty draft without a manual choice.
- Preserve newer text, photo and filing choices when an earlier save completes.
  An immediate submission lock prevents overlapping drops; a failed submission
  reuses its generated row IDs when retried with the same input in that session.
- Preflight the mutation limit before constructing a multi-project/raw drop.
- Correct the project progress gradient's numeric stop offset; the previous
  leading-dot string caused repeated native SVG warnings during project checks.

## Verification

- Ten capture-recovery tests cover ordered writes, reopen timing, failure and stale
  retry, draft schema updates, active-draft defaults, late save completion,
  overlapping submissions, stable retry IDs, complete multi-project content and
  mutation-limit preflight. All 67 repository tests pass with folder tests included.
- Workspace typecheck/lint and production Expo web export pass.
- Isolated production DumpScreen fixture (`node scripts/navigation-review.mjs
  --capture-recovery`) checked delayed save completion while newer text was typed,
  default/manual kind behavior, failed save and retry with identical IDs. Browser
  warnings/errors were empty.
- Installed standalone APK: multiline dump text and manual design kind survived
  force-stop/restart. Filing then undo removed only the disposable test capture;
  next empty draft used the default kind. No fixture brief was retained.
- The final folder-motion APK includes these capture changes. Project and quick
  capture's new recovery paths still need dedicated end-to-end device checks;
  shared pure-helper tests do not replace that acceptance.

## Boundaries

Retry ID reuse is scoped to the mounted capture attempt. A process killed between
server acknowledgement and local completion is not claimed to be deduplicated by
this change. Full offline/reconnect, uncertain-acknowledgement recovery, real photo
acquisition and cross-process submission acceptance remain open in the task list.
