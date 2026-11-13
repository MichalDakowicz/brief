# SVG colours and USB keep-awake

Batch briefs: `c16ddabe-2545-43e7-b936-1aa2c59c8ef3` and
`fbe73d60-b879-43fd-84cf-3afb04be8d76`.

The user clarified in chat that SVG artwork should offer original colours or
monochrome, and keep-awake should work only while Brief is open, with an in-app
button to turn it off.

## SVG artwork

Both project editors have an original-colours/monochrome selector for uploaded
SVGs. The `projects.art_monochrome` boolean defaults to true so existing projects
retain their appearance. Older caches also default to monochrome when the field
is absent. New SVG uploads store sanitized vector content with its original
colours intact; monochrome is a rendering choice, so switching back can recover
those colours without another upload. Previously flattened monochrome uploads
need the original SVG uploaded again.

Web and Android share the SVG normalizer in `packages/core/src/projectSVG.ts`.
It keeps geometry, safe colour values, local references and gradients, and removes
executable content and external resource references. Web sanitizes existing SVG
downloads as well. Original-colour artwork is drawn as an image on web and sanitized
SVG XML on Android; monochrome uses the existing project foreground colour.
Tiles, project headers, folder artwork and native project marks use the saved mode.

The web editor's artwork loading hook was separated to keep the editor below the
repository's file-size limit. The isolated development fixture now persists its
artwork locally instead of attempting authenticated Storage writes.

### Verified

- In-app browser imported a synthetic SVG containing a red/orange gradient and a
  blue circle, previewed original colours, created a project and reopened it.
- Switched the saved project to monochrome, saved and fully reloaded it. The
  monochrome mode persisted.
- Reopened the editor, restored original colours, saved and fully reloaded again.
  The original red/orange and blue artwork returned. Final browser warning/error
  logs were empty.
- Screenshots: ignored `artifacts/svg-original-preview.png`,
  `artifacts/svg-monochrome-preview.png`, and `artifacts/svg-restored-project.png`.
- Two new regression tests cover original gradient/paint preservation, stable
  normalization, switching modes without changing the stored source, and rejecting
  external URL paint/CSS. Existing SVG safety tests still pass.
- 112 root tests and 156 web tests pass (268 total). All workspace typechecks and
  lint pass. Production web build and the combined ARM64 Android release build pass.
- Combined release artifact: ignored `artifacts/brief-svg-usb.apk`. Its packaged
  JavaScript SHA-256 matches the current generated bundle. This build requires the
  pending SVG migration before installation for normal use.

### Database release still pending

Migration: `supabase/migrations/20261113000000_project_svg_mode.sql`.
It adds one boolean with a constant default in a short transaction and uses a
five-second lock timeout. Existing project RLS and Storage policies are unchanged.
The existing `apply_changes` function inserts only supplied JSON keys, allowing
older clients to continue using the database default for the new column.

Verified the linked target is Brief, `brcwbinkffupgsebwbpl`. The installed CLI is
v3.0.0, so hosted commands need an explicit `--remote` target. A migration dry run
stopped before connecting with `AccessTokenRequiredError`: the CLI is signed out.
No hosted schema change has been made. The user was asked to run
`npx supabase login`; a test query and hosted save/reload verification remain pending.
Do not publish the combined clients before applying and verifying the migration.

## USB keep-awake

Android's native module stores an opt-in, device-local setting. A battery receiver
checks the USB plug bit; foreground/background callbacks manage Brief's window
`FLAG_KEEP_SCREEN_ON`. Disabling the setting, unplugging USB, backgrounding Brief,
or destroying the module releases the request. No global Android sleep setting or
privileged permission is changed.

Settings → agents contains the switch. While active, a notice across Brief's
screens, including signed-out screens, provides a quick off button. The preference
does not sync to other devices or accounts.

### Verified and pending

Mobile typecheck/lint and a fresh standalone ARM64 release build pass. The
USB-only build is saved at ignored `artifacts/brief-usb-awake.apk`; its production
source does not depend on the pending SVG migration.

ADB showed no connected device when installation was attempted. The user was
asked to reconnect it. Real-device verification is still required for the settings
switch, notice/off button, restart persistence, USB disconnection and foreground
transitions, including actual window-flag inspection and Brief runtime logs.
Neither brief is settled as done while these release checks are outstanding.

References: [Android screen-on behavior](https://developer.android.com/develop/background-work/background-tasks/awake/screen-on),
[Supabase migration workflow](https://supabase.com/docs/guides/deployment/database-migrations),
and [CLI v3 hosted targeting](https://supabase.com/changelog/supabase-cli-v3).
