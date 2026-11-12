# Mobile project opening preference — 12 November 2026

Brief `81396739`. The user selected matching web behavior: use the global default
on first visit, then remember each project's chosen view.

Dump settings now exposes state, kind and days under “how a project opens”. The
control uses the shared `projectView` account preference. Board remains on web and
desktop, as described in the existing native view menu. Unsupported/malformed
preferences fall back to a valid stored project view or state.

Project screens persist their chosen view locally per account and project, using
the existing durable draft storage. Later default changes affect unvisited
projects; saved project views keep their selection. The running-work shortcut
still switches to state view and jumps to “on it”.

## Validation

- 110 repository tests pass. Mobile typecheck and lint pass.
- Fresh standalone ARM64 release APK built and installed on the Android phone.
- Phone checks: choose kind in dump settings and observe first-visit kind view;
  choose days for Brief, force-stop/relaunch the app, and confirm kind remains the
  global default. Changing that default to state still reopens Brief in days.
  Restored both the original state default and Brief's state view. No live brief
  contents or statuses were edited; Brief JS/runtime logs were clean.
- In-app browser testing used the production mobile components in the isolated
  project fixture. Settings changes use the fixture store; no live data is involved.
- Browser checks: choose kind before opening Brief and observe kind view; change
  Brief to days, change the default to state and reopen Brief in days; first visit
  to Solar uses state. Reload retains Brief's days view. The running-work shortcut
  returns to state view. Screenshot: ignored `artifacts/project-opening-browser.png`.
- Browser fixture now exposes dump settings and respects mutation keys, allowing
  account-preference updates without depending on a live account.

## Release

Installable APK: ignored `artifacts/brief-project-opening.apk`. This batch changes
mobile code only. It is stacked on `fix/mobile-project-view-consistency` (PR #34),
preserving the existing review stack and previously released changes.

The separate phone-availability idea `fc779c46` is deferred until Desk mode, per
the user's answer in chat. It is not included in this implementation.
