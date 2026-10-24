# Projects and brief stack continuation — 24 October 2026

References: mobile prototypes R31 and R32 (including R33), plus the user's chosen
W301 shelf editor at `http://127.0.0.1:4177/design/web/prototype/W301-shelf.html#/projects/apps`.
The user requested W301's custom-colour, SVG and image behavior in separate mobile
sheets, and explicitly asked to keep the folder open/close animations.

## Batch changes

- New-project form now separates name, appearance, repo/path and shelf. Appearance
  and repo edits return to the intact creation draft. Existing project actions open
  dedicated rename, appearance or repo sheets and update only their own fields.
- Appearance has a preview and separate colour, icon and picture controls. Colour
  selection includes W301's palette, saved custom swatches, saturation/brightness,
  hue, hex input and preview. Invalid hex cannot be saved.
- SVG/picture upload uses the official Expo document picker. Imported SVG geometry
  renders in one colour; scripts, external resources and unsupported content are
  excluded. Common inline/class stroke styles are retained. Raster imports use the
  existing crop screen; saved local crop metadata retains the source for recropping.
- Project pictures fill the tile/header artwork. Large-text shelf uses two columns,
  larger names/icons, and measured row heights. New projects land after pinned
  projects and before other unpinned projects, with a 1.2-second folded corner.
- Project header adds scoped search and editable repo/path, including the compact
  header. GitHub remote labels omit the host prefix.
- Inline project capture adds picture acquisition/crop/removal and text-selection
  formatting/copy. Shared capture construction preserves notes and attachments.
- Filter chips wrap, archive is independently filterable, and view menu stays in
  the viewport. Finished sections show separate done/parked/archive subheadings.
- Held selection replaces navigation with a fixed bottom toolbar. State and move
  actions use undoable batches; moving includes the unfiled destination. Cancelling
  drop preserves selection. Active/blocked rows are not overridden by an old unread
  debrief. Questions/running/debrief rows route to their matching destination.
- Acknowledged mutations persist their resulting cache before removing their
  replayable outbox batch. This closes a restart window found during artwork tests.

## Verification

- Workspace typecheck/lint and production Expo web export pass. Full suite passed
  75 tests; the final isolated new-project-position regression also passes (76 total).
  Tests cover archive/state precedence, custom-colour conversion/validation, SVG
  geometry/styles/resource stripping, acknowledgement write ordering and failures.
- Production-component fixture: `node scripts/navigation-review.mjs --projects`.
  Browser checks covered staged creation, appearance changes, folded new tile,
  two-column large text, held move/undo, finished subgroups and custom hex/swatches.
- Fresh standalone ARM64 release APK built and installed on Nothing A059P; final
  artifact is ignored `artifacts/mobile-project-flow.apk`. Never used Expo Go.
- Phone checks: created disposable project; preserved its name through appearance
  and repo sheets; saved repo/path; renamed without changing repo/path; imported a
  synthetic two-colour SVG and verified monochrome rendering; picked custom hex;
  saved SVG/custom colour survived force-stop/restart.
- Synthetic raster file imported through the document picker, square-cropped,
  rotated right then left, saved and reopened. Picture and square crop selection
  survived restart; recrop used the original source.
- Inline project capture filed a disposable design brief. Archive filter produced
  the no-match state; clearing restored the row. Hold selected the row and replaced
  navigation; setting done exposed finished, with undo restoring the row. Scoped
  search found that brief within the project.
- Disposable brief and project were dropped through their confirmation flows and
  their undo toasts settled. Synthetic picker files were removed from MediaStore.
  Original records were not edited. Final filtered ReactNativeJS/AndroidRuntime
  warning/error logs were empty. Screenshots/hierarchies remain in `artifacts/`.

## Remaining acceptance

This is a larger R31–R33 implementation batch, not whole-board acceptance. Real
paired-host runs/push delivery, every menu and state permutation, full physical
accessibility/large-font matrix, iOS picker behavior, cross-device artwork editing
and exhaustive timeline/pixel comparison remain open. Raster crop source metadata
is local to this phone; another device can crop the saved raster, not recover its
original source. SVG import supports vector paths/shapes, not every SVG feature.
Sending held briefs still hands off to the production new-chat flow; one-run-each
composition remains part of the unfinished chat work. Folder animation is retained.
