# Project capture scroll stability

Brief `38b1f083-e287-478a-a1b7-9e8ee66ac21b`.

The web project motion hook measured rows while its earlier transforms were still
running. A capture save causes several renders as persistence, draft clearing and
peer updates settle. Temporary animated positions could become the next layout's
baseline, making unrelated groups visibly jump even with an unchanged scroll
offset. The hook now cancels its own animations during layout cleanup before
measuring again, and releases its scroll listener on cleanup.

When capture is above the viewport, the hook preserves the first visible existing
row across list changes. It tracks user scrolling between renders and adjusts the
scroll position by that row's layout displacement. It skips movement animations
for that anchored update. At capture, the existing row movement animation remains;
board views and view changes do not use this reading anchor.

## In-app browser verification

Used the in-app browser and isolated development fixture, with no live account:
`/projects/20000000-0000-4000-8000-000000000001?preview=design&fixture=capture`.
The fixture provides a one-shot local save failure through a nested store context;
the normal capture, persistence and peer broadcast paths run unchanged otherwise.
The failure control is absent from the production assets.

- Before the fix, submitting at scroll 107 briefly displaced an unchanged needs-you
  row from its settled position around 460 to around 691 pixels. The scroll offset
  itself did not change. This confirmed a row-animation jump.
- With the final code, submission failure retained the draft, kept scroll at 107,
  and kept the observed row at 460 pixels within one pixel of rendering precision.
  Retrying cleared the draft, produced exactly one matching brief, and retained
  scroll 107 and row position 460.
- A real save in a second isolated browser tab exercised the store's durable peer
  update path. While reading below capture, the observed existing row stayed at
  exactly 369.25 pixels as scroll adjusted from 1043 to 1106 for the added row.
  An earlier check similarly held a row at 236.25 while scroll changed 856 to 919.
- Final browser warning/error logs after reload were empty. Development hot reload
  needed a reload when the hook signature changed; checks above use reloaded code.
- Screenshot: ignored `artifacts/project-scroll-browser.png`.

## Android regression verification

Built this branch's standalone ARM64 release APK and installed it on the connected
phone. Native production source did not require a change: the earlier list-mount
fix remains effective.

- Opened the Brief project, scrolled down, expanded capture, typed a temporary QA
  thought and dropped it. The project list stayed mounted, capture collapsed, and
  exactly one new row appeared.
- The `no pc paired` row retained bounds `[47,91][1033,176]` before and after drop;
  the collapsed capture returned to `[47,204][1033,321]`. The page did not reset to
  its initial position.
- Opened and archived the temporary `qa project scroll check` record after the
  check. No existing user content was changed.
- Brief's process logged no JavaScript warnings or Android runtime errors.
- Installable APK: ignored `artifacts/brief-project-scroll.apk`. Build and runtime
  logs: `artifacts/project-scroll-android-build.log` and
  `artifacts/project-scroll-native-runtime.log`.

## Checks and release

156 web tests and 110 root tests pass; all workspace typechecks and lint pass.
The final fixture export also passed web typecheck/lint. Web release uses
`npm run deploy:web` to https://debriefit.web.app. No database changes are needed.
Verified that the served entry scripts, stylesheet and `Project-BCF9Mi3P.js`
match the corresponding local production assets by SHA-256.

Incoming changes were verified with the web store's peer persistence/broadcast
path. A separate external Supabase writer and an injected native storage failure
were not used; the native check covers the real successful capture flow.
