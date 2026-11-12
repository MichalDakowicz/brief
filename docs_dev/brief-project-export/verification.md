# Brief and project ZIP export

Brief `74df0ed6`. The user requested actual attachment files in ZIP archives.

Brief and project menus on web and Android now offer JSON, text and Markdown
exports. Each ZIP contains the chosen document and its attachment files. Text and
Markdown exports also include a structured JSON manifest. Project export includes
all its briefs, including finished and archived records. Notes, questions and
answers, document references, state and importance are preserved. Chat transcripts
and project artwork are outside this brief export scope.

The shared `@brief/core` implementation scopes related records, removes private
storage locators from the manifest, creates safe unique archive paths and fails
the entire operation if any attachment cannot be read. Web uses cached file bytes
before authenticated Storage downloads. Android uses pending upload bytes before
fetching an authenticated signed URL. The signed URLs are not written into exports.
No database, bucket or access-policy changes were needed.

## Validation

- 156 web tests and 110 root tests pass (266 total). All workspace typecheck and
  lint commands pass. Export regressions cover scope isolation, finished/archived
  records, answer preservation, safe distinct paths, exact file bytes, all formats,
  empty projects, missing parents and attachment failures.
  Markdown links also encode fragment characters, and filename truncation preserves
  Unicode characters without splitting surrogate pairs.
- In-app browser checked the production web app's isolated fixture. A synthetic
  68-byte PNG was attached to a brief, exported as JSON ZIP and extracted: its
  SHA-256 matches the source file exactly, and only the selected brief appears.
- Project Markdown export contained all 12 project briefs, including finished
  records, plus a JSON manifest and three actual attachments. Export browser logs
  had no warnings or errors. Screenshot: `artifacts/export-browser.png`.
- Fresh standalone ARM64 release APK built and installed on the connected phone.
  Exported the existing archived QA brief with its real `qa-image.png` attachment.
  Android opened the share sheet with `brief-temporary qa fixture edited on web.zip`.
  The sheet was dismissed without choosing a recipient. No live records were edited,
  and no Brief JS warnings or runtime errors were logged.
  Markdown export was checked first; text export was repeated on the final rebuilt APK.
- Installable APK: ignored `artifacts/brief-export.apk`. Browser archives and byte
  checks: ignored `.tmp/export-check/`. Build logs: `artifacts/export-android-build.log`
  and `artifacts/export-web-deploy.log`.
- Final native packaging explicitly invalidated the generated Metro bundle because
  Gradle's incremental inputs did not notice a shared-package-only change.
  The APK's bundled JavaScript hash matches the newly generated bundle.

Archives are assembled in memory. Large projects with many large attachments can
require substantial memory. Referenced URLs and repository documents remain
references; only files attached to the exported briefs are bundled.

## Release

Web release uses `npm run deploy:web` at https://debriefit.web.app. Android release
is installed on the phone and available through the local APK above. This branch
is stacked on `feat/mobile-project-opening-preference` (PR #35), preserving the
existing review stack and prior releases.

The final served HTML and affected JavaScript bundle hashes match the local
production build.
