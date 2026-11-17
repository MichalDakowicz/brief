# Small web fixes — 2026-11-12

This batch covers Brief entries `550de4d6`, `5124dca5`, and `0c7fafe9`.

- Brief tabs derive their labels from current store wording, including inactive tabs,
  duplicated tabs across panes, restored tabs and routes with search highlights.
  Pane labels are persisted and the current history entry is replaced without adding
  navigation steps. Notifications remains the single writer of the browser title,
  preserving the waiting-question count prefix.
- The shared project/inbox row displays `1 note` and plural `notes` for larger counts.
- Project glitch badges count unarchived glitches in open, doing or blocked states.
  Done and parked briefs no longer contribute.

Validation: all 151 web tests, typecheck, lint and production build pass. Regression tests
cover label propagation across panes, unchanged routes and focus, missing records,
restored labels and unchanged-object identity.

Browser checks used the isolated local design fixture in Comet. Saving edited
wording updated the heading, app tab and browser title immediately and survived a
reload. Adding one line to a brief produced `1 note` on its project row. The shelf
showed two active glitches while excluding the fixture's finished glitch. No live
account records were changed during these checks.

The branch is stacked on `fix-project-capture-scroll-and-order` (PR #31), matching
the existing review stack and retaining the previously deployed changes.

Released with `npm run deploy:web` to https://debriefit.web.app. SHA-256 hashes of
the served HTML and the entry, navigation, project, shelf and inbox JavaScript
bundles match the local production build.
