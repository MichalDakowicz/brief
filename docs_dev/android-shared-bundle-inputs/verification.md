# Android shared-package bundle inputs

Brief `a32e92c6-de90-48ac-996e-b95e5e2a6296`.

React Native's `BundleHermesCTask` watches JavaScript and TypeScript beneath its
working root, which is `mobile/` here. Shared source under `packages/` was outside
that input tree, so Gradle could reuse stale release JavaScript after shared-only
edits.

The tracked Expo plugin now configures every bundle task with an additional
relative-path input tree for `packages/`, including package manifests and assets.
It excludes nested dependency folders and build/dist outputs. Root manifests and
the lockfile, plus the mobile manifest, Metro configuration and Expo app
configuration, are also explicit inputs. The Metro working directory stays the
same. Unchanged builds retain Gradle's incremental checks.

This lives in `mobile/plugins/withBriefBuild.cjs`, rather than the ignored,
generated Android project. Expo prebuild applies it to fresh native projects.

## Verification

- Ran Android Expo prebuild with the tracked plugin. Applying its Gradle mod again
  leaves the generated configuration unchanged; generating from the unmodified
  template reproduces the prebuilt configuration.
- Built `:app:createBundleReleaseJsAndAssets`, then repeated it without edits:
  the second build reported `UP-TO-DATE`.
- Temporarily changed a bundled error string in
  `packages/core/src/exportDocument.ts`. Gradle's `--info` log identified
  `briefSharedPackages` as changed and rebundled; the compiled bundle SHA-256
  changed. Restoring the source and building again reproduced the baseline hash.
- Repeated the same check with the inbox empty-state string in
  `packages/ui/src/index.tsx`, with the same result. Both source files were
  restored byte for byte; neither probe is part of this change.
- Baseline and restored bundle SHA-256:
  `13749875A5DE98D5E9906E44046FF467531D18D693CF3EAFB6AFB5C77ABD3562`.
- All workspace typechecks and lint pass; 110 root tests pass. The final plugin
  formatting also passed a targeted ESLint check.
- Probe logs are ignored artifacts:
  `artifacts/shared-inputs-{core,ui}.log`, the corresponding `-restored.log`
  files, and `artifacts/shared-inputs-unchanged.log`.
- Built the final ARM64 release APK with `:app:assembleRelease`, without deleting
  the generated bundle or forcing tasks. Packaging reused the correctly restored
  bundle. The APK entry `assets/index.android.bundle` matches the baseline hash.
- Installed that APK on the connected Android phone, launched Brief, and opened
  the existing archived QA brief `59c01345-372e-4a36-8f50-7ec664f6f01c`.
  JSON export opened Android's share sheet with
  `brief-temporary qa fixture edited on web.zip`. Dismissed it without choosing a
  recipient. No records were changed. Brief's process logged no JavaScript
  warnings or Android runtime errors during the smoke check.
- Installable release: ignored `artifacts/brief-shared-bundle-inputs.apk`.
  Build log: `artifacts/shared-inputs-android-build.log`; filtered runtime log:
  `artifacts/shared-inputs-runtime.log`.

References: [Gradle file inputs](https://docs.gradle.org/current/userguide/working_with_files.html)
and [Expo config plugin mods](https://docs.expo.dev/config-plugins/mods/).

## Scope

This fixes shared-package and declared configuration invalidation. It does not
change app behavior or disable caching. Future generated source outside these
trees must be declared as an input by the component that introduces it.
No web component changed, so this release needs an Android APK only.
