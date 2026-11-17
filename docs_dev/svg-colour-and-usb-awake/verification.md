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
  JavaScript SHA-256 matches the current generated bundle:
  `4A1C96A7794A3F6F8448B3B8C221C6B71B645B6C355A661F32D5770290CF2979`.
- Installed the fresh standalone ARM64 release on the Nothing Phone (3a) Pro.
  Imported the same synthetic SVG through Android's actual document picker,
  saved original colours, switched to monochrome, and restarted Brief. The saved
  monochrome selection persisted; restoring original colours recovered the
  gradient and blue circle without changing the uploaded source path.
- The Android picker uses the all-files collection because this phone's image
  collection hid SVGs despite their correct MIME type. Existing file validation
  still rejects unsupported files.
- Native screenshots: ignored `artifacts/svg-native-original.png` and
  `artifacts/svg-native-monochrome.png`. Brief-only warning/error logs were empty.
  The temporary empty QA project and local phone fixture were removed afterward.

### Database and web release

Migration: `supabase/migrations/20261113000000_project_svg_mode.sql`.
It adds one boolean with a constant default in a short transaction and uses a
five-second lock timeout. Existing project RLS and Storage policies are unchanged.
The existing `apply_changes` function inserts only supplied JSON keys, allowing
older clients to continue using the database default for the new column.

On 17 November 2026, applied the migration to the actual self-hosted Brief backend
at `brief-api.dakowicz.xyz`, container `sb-brief-db` on `home-server`, using its
existing `supabase_admin` table-owner role. The old cloud reference is historical.
No Supabase cloud login is needed. `scripts/apply-server-migration.ps1` checks the
Brief project identity, applies reviewed SQL and records its exact source/version
in a private migration ledger in one transaction. See `docs/database.md` for the
cutover baseline and why historical migrations must not be replayed.

Verified the column's type, default and nullability, its history entry and all 28
existing projects retaining monochrome. A rollback-only authenticated-role check
updated the owner's row and updated zero rows for an unrelated identity. Anonymous
and authenticated clients cannot read the private ledger. Native save/reopen
checks also confirmed PostgREST accepts and returns both modes.

`npm run deploy:web` completed successfully at https://debriefit.web.app. The live
entry scripts, stylesheet and project editor asset hashes match `web/dist`.

## USB keep-awake

Android's native module stores an opt-in, device-local setting. A receiver checks
the system USB-state broadcast's connected flag; foreground/background callbacks manage Brief's window
`FLAG_KEEP_SCREEN_ON`. Disabling the setting, unplugging USB, backgrounding Brief,
or destroying the module releases the request. No global Android sleep setting or
privileged permission is changed.

Settings → agents contains the switch. While active, a notice across Brief's
screens, including signed-out screens, provides a quick off button. The preference
does not sync to other devices or accounts.

### Verified on the installed release

The phone reports AC charging even while USB data and ADB are connected, so using
the battery USB charging bit was insufficient. The final build uses the actual
USB connection state, including its sticky initial value after restarting Brief.

- Settings switch enables the active notice and Brief's `KEEP_SCREEN_ON` window
  flag. The quick off button hides the notice and clears the flag.
- Both enabled and disabled preferences survive force-stop/process restart.
- Backgrounding Brief clears its own window flag once the lifecycle transition
  completes; foregrounding restores it while enabled and connected.
- The user physically unplugged and reconnected the phone with Brief open and
  confirmed the notice disappeared and returned. After reconnection, ADB confirmed
  the notice and native window flag were active again.
- Brief-only JavaScript warning and Android runtime error logs are empty.
- Evidence: ignored `artifacts/usb-awake-enabled.png` and
  `artifacts/usb-awake-runtime.log`. The final combined release is
  `artifacts/brief-svg-usb.apk`; the older USB-only preview is superseded.

References: [Android screen-on behavior](https://developer.android.com/develop/background-work/background-tasks/awake/screen-on),
[Supabase migration workflow](https://supabase.com/docs/guides/deployment/database-migrations),
and [CLI v3 hosted targeting](https://supabase.com/changelog/supabase-cli-v3).
