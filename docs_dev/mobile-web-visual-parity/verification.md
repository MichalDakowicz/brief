# Mobile and web visual parity

22 November 2026 · Brief `9cd45a8c` · [comparison baseline](https://github.com/MichalDakowicz/brief/pull/42)

The seven compared surfaces now use shared presentation rules for the controls and information they have in common. The phone keeps its bottom navigation and sheets. Web keeps its rail, keyboard shortcuts, side panels, and Board view.

| Surface | What was verified | Matched preview |
| --- | --- | --- |
| Shelf | The shelf header counts projects on both platforms. A project with one brief says “1 brief” in its tile and accessible name. Folder opening, pin and glitch badges, and keyboard opening on web were exercised. | [Shelf](screenshots/catalog.webp) |
| Project | The same records appear in the expected state groups. Both show the note count on the running row. Opening Finished exposes the archived example alongside Done and Parked. | [Project](screenshots/project.webp) |
| Capture | Both show the guessed marker on Glitch for the same draft. Empty input disables Drop. Failure leaves the draft editable in both clients. The mobile preview also exercised a pending save and completion. | [Capture](screenshots/capture.webp) |
| Brief | The same note order and caption-to-picture relationship render on both. The picture decodes and opens from its line. Standalone cover images stay separate. | [Brief](screenshots/brief.webp) |
| Inbox | The same question and unfiled brief appear in their sections. Both offer the same choice count and use the same heading and explanation for an empty Inbox. | [Populated](screenshots/inbox.webp) · [Empty](screenshots/inbox-empty.webp) |
| Search | “redirect” stays inline inside the matched title. The no-match screen reflects whether the settled filter excludes archived briefs. | [Results](screenshots/search.webp) · [No results](screenshots/search-empty.webp) |
| Settings | Dump preferences share labels and descriptions. On the shared snapshot, both account screens show eight briefs, five open, and one archived. | [Dump preferences](screenshots/settings.webp) |

Account totals include archived records. Open counts include Up next, On it, and Needs you among nonarchived records. The last-project preference defaults to on, matching web. A saved off setting is respected.

## Reproduce

- Start the React Native Web fixture with `node scripts/navigation-review.mjs --visual-parity`. Its screen toolbar switches between surfaces and its save controls exercise pending and failed writes.
- Start Vite with `npm run dev --workspace @brief/web`. Append `?preview=design&fixture=visual-parity` to the web route, or use `fixture=visual-parity-empty` for an empty Inbox. The shared snapshot is in [visualParityData.ts](../../scripts/fixtures/visualParityData.ts).
- The pairs show the 390 × 844 mobile preview and 1440 × 900 web view. The mobile fixture toolbar is cropped. The simulated attachment URL and capture failures are local to the preview checks.

## Release checks

- Workspace typecheck and lint passed. The root, web, and MCP suites passed with 115, 159, and 4 tests.
- Project and Capture fit the 1024 × 768 web window without horizontal page overflow. The mobile Capture fixture also fit at 390 px with larger text.
- Firebase Hosting returned the new production bundle on the root, Dump, Projects, Inbox, Search, and Dump Settings routes. [Live Brief](https://debriefit.web.app/)
- Installed the ARM64 standalone Android release and verified its SHA-256 against the build. Opened Capture, the shelf, project, brief, Inbox, both Settings screens, and populated Search on the phone. Search highlights were inline. The Brief process logged no JavaScript or Android runtime warnings or errors during the check. Native screenshots use the existing account and are kept locally. The release APK is at `artifacts/brief-visual-parity.apk`.
