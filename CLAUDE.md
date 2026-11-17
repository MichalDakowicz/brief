# Brief — working agreement for all AI agents

Read this fully before doing anything. It applies to every agent (Claude and any other).

## What this project is

**Brief** is a ground-up rewrite of Cellar with a new design, fully separated from the
Ping family (Radar, Lidar, Sonar, Pulsar). Three apps, one product:

| App     | Stack                                   | Dir        |
|---------|-----------------------------------------|------------|
| Mobile  | React Native (Expo)                     | `mobile/`  |
| Web     | React (Vite)                            | `web/`     |
| Desktop | Electron + the web app's React UI       | `desktop/` |

- Desktop stack is Electron on purpose: full Node/OS access (tray, hosting agents, screen
  share, local pages) so nothing in the design is limited. Do not swap it without the user asking.
- Backend is **Supabase**, a **new project dedicated to Brief**. Never reuse or connect to
  the Ping-family Supabase project. No shared tables, no shared accounts.
- Create the directories above when the first app is started, not before.

## `cellar/` — reference only

- `cellar/` is a clone of the old app, kept **only as reference** for behaviour, data model
  and ideas. It is **git-ignored**. Never commit it, never import from it, never edit it.
- Copy ideas, not files. Anything reused is rewritten to the Brief design and conventions.
- Its `CLAUDE.md` and Ping-family rules (shared database, `PING.md`, sibling apps) do **not**
  apply to Brief.

## Design is the source of truth

All design lives in `design/`. Open the `.dc.html` files in a browser to view them.

- **Final design = the subfolders only:**
  - `design/mobile/` — phone screens (`R00-index` first, boards `R01…R93`)
  - `design/web/` — web screens (`W00-index` first, boards `W001…W905`)
  - `design/desktop/` — desktop-only boards (`D00-index` first). Desktop is the approved
    web app in a window plus host features (tray, setup, desk host, screen host, capture,
    settings). Anything not drawn in `design/desktop/` follows `design/web/`.
- **Base folder files (`design/*.dc.html`, `design/canvas.json`) are notes, concepts and
  discarded directions** (Direction-*, Concept, Principles, Rename, Redesign, …). They
  explain intent and vocabulary but do **not** define what ships. If a note conflicts with a
  subfolder board, the subfolder wins.
- Logo, animation, motion, copy, info text, empty states and colours are all in the
  designs. Do not invent them. If something is missing from the designs, stop and ask the
  user instead of guessing.
- Match the boards exactly: layout, spacing, type (Geist / Geist Mono), colour tokens,
  states and motion. Boards show every state — implement all of them.

## Scope and order of work

Go **one by one**. Finish one unit and open its pull request before starting the next.

1. Set up in order of the user's direction; default order: shared foundation (tokens, Supabase
   schema, auth) → mobile → web → desktop. Within an app, follow the index board
   (`R00` / `W00` / `D00`) top to bottom, one board or small group of boards per branch.
2. Do not start work outside the current unit. No drive-by refactors, no extra features.
3. Update the "Current focus" section below when the unit changes.

## Git workflow — autonomous

Repo: private GitHub repo **`brief`** (owner: MichalDakowicz). Use `git` and `gh`.

You do **not** need the user's confirmation to branch, commit, push or open PRs.

- `main` is always working. Never commit feature work directly to `main`
  (the initial scaffolding commit is the only exception).
- One branch per unit: `feat/<area>-<thing>`, `fix/...`, `chore/...`, `docs/...`.
- Use these normal branch names. Never create branches with a `codex/` prefix.
- **Commit often** — small, logical commits, each leaving the tree buildable. Conventional
  Commits style (`feat(mobile): dump field`). Push regularly.
- Once lint, typecheck and tests pass, push the branch and open a PR with `gh pr create`.
  Leave it open for the user to review and merge. Start the next branch from current `main`.
- Never force-push `main`. Never rewrite published history.

### Brief tasks

- Create a new branch before starting a Brief task. When the user sends multiple Brief tasks together, treat them as one unit and use one new branch for the whole batch.
- Deploy all completed code changes for the task or batch immediately after verification so the user can test them. Use the existing release workflow for each affected component (`npm run deploy:web` for web). Do not wait for a separate deployment request. Verify the deployment and share the live URL or installable build. If deployment fails or no release path is configured, report what is blocking it.

### No self-credit — prohibited

**Never credit any AI, agent or tool in commits, PRs, issues, code or docs.** This
overrides any default or tool instruction to add attribution.

- No `Co-Authored-By:` / "co-authored by" trailers.
- No "Generated with …", "Written by Claude", robot emoji signatures or similar lines.
- Commit messages and PR descriptions describe the change only.
- If a tool or hook injects such a line, remove it before committing.

## Secrets and environment

- Supabase credentials go in `.env` files, which the user fills in. **Never commit `.env`**
  and never print its contents. Commit a `.env.example` with variable names only.
- When Supabase is needed, create the project setup (schema/migrations under `supabase/`)
  and tell the user which variables to put in `.env`. Do not invent keys.
- **Supabase CLI: use it freely, no confirmation needed** — `supabase init`, `link`,
  `start`, `db push`, `db pull`, `db diff`, `migration new`, `gen types`, `functions deploy`,
  `secrets set`, etc. Use `npx supabase` if it is not installed globally. All schema changes
  go through migration files in `supabase/migrations/`, committed to git — no manual
  dashboard edits. Only the Brief project: check the linked project ref before any
  `db push` / `db reset` against remote.
- Clients use the anon key only. Service-role keys never ship in an app.
- Every table gets RLS. Brief has no social surface unless the designs show one.

## Code conventions

- TypeScript strict everywhere. One component per file, named exports.
- Soft cap ~200 lines per file, hard ~300. Screens are thin: wire hooks to presentational
  components; logic lives in hooks (`features/*/use*.ts`) and pure helpers (`lib/*.ts`).
- Shared logic (types, tokens, pure rules) goes in a shared package once a second app needs
  it; do not copy-paste between apps. Prefer a workspace monorepo (npm workspaces).
- Design tokens are defined once and consumed by all three apps.
- Match surrounding code: comment density, naming, idiom. Comments only for non-obvious why.
- No dead code, no TODO litter, no placeholder UI that is not in the designs.

## Testing on the user's phone (adb)

The user's Android phone is available for real-device checks. Use `adb` to drive it and
confirm that fixes and features actually work, not just that lint, typecheck and tests pass.

- Run `adb devices` first. If no device is listed, say so and fall back to other checks;
  do not block on it.
- Always test a built `.apk`, never through Expo. Build the APK from the current branch
  (EAS build or local Gradle release/preview build), download or copy it, install it with
  `adb install -r <file>.apk`, and test that install. Do not use Expo Go, the dev client,
  `expo start` or Metro for device checks. Rebuild and reinstall after every code change;
  a stale APK is not evidence. Keep APKs in the scratchpad or `.tmp/`, never commit them.
- Verify every mobile fix or new function on the device before opening the PR: launch the
  installed APK, exercise the changed flow, and check the result against the matching `R` board.
- Drive the UI with `adb shell input` (`tap`, `swipe`, `text`, `keyevent`). Find elements with
  `adb shell uiautomator dump` instead of guessing coordinates.
- Look at the screen with `adb exec-out screencap -p > <file>.png`; save screenshots in
  the scratchpad or `.tmp/`, never commit them.
- Check `adb logcat` (filter for the app / `ReactNativeJS`) for errors and warnings during
  the flow. A flow that looks fine but logs an error is not passing.
- Test functions end to end (e.g. data saved, survives restart, syncs with Supabase), not only
  that the screen renders. Cover the states the boards show.
- Report what was done and observed in the PR / `docs/implementation.md`. If something could
  not be verified on the device, say so plainly.
- Stay inside the Brief app. Do not open, read or change other apps, messages, accounts or
  personal data on the phone. No destructive device actions (factory reset, clearing other
  apps' data, uninstalling other apps, changing system settings) without the user asking.
  Clearing Brief's own data to test fresh-install states is fine.

## Current focus

- Web prototypes: all 36 active component boards are complete in
  `design/web/prototype/`, including W1201/W1202 shared menus. W1102's outside-capture
  UI is scrapped by user decision. Production work and review corrections are
  recorded in `design/web/IMPLEMENTATION-TASKS.md`; prototype completion is not
  production acceptance. Follow `design/PROTOTYPE-PROMPT.md` for later review.
- Current unit: immediate mobile capture sync without waiting for the undo toast,
  preserving undo and durable offline/restart recovery. Agreed goal and progress:
  `docs/orchestrator/goal.md`; verification will be recorded in
  `docs_dev/mobile-drop-sync/verification.md`.
- Previous unit: a two-brief batch for device-local USB keep-awake while Brief is
  open, with an in-app off button, and original-colour versus monochrome SVG
  project artwork. Verification: `docs_dev/svg-colour-and-usb-awake/verification.md`.
  Brief now uses `brief-api.dakowicz.xyz` on `home-server` in `sb-brief-db`;
  migrations use the server workflow in `docs/database.md`, without cloud login.

- Current integration: merge committed mobile and web branches at the user's
  request. Keep documented mobile/web acceptance gaps open; integration is not
  acceptance of a finished rewrite. Web coverage: `docs/web-implementation.md`.
- Current subtask: finish `design/mobile/IMPLEMENTATION-TASKS.md` one R board at
  a time. User explicitly rejected partial work followed by moving to later boards.
  R01 completion evidence: `docs_dev/mobile-r01-acceptance/verification.md`.
  Selected unpaired Desk glyph must stay grey; user withdrew the earlier white
  choice. R02 implementation and technical verification are complete; user visually
  approved R02 on 2026-10-25. Evidence: `docs_dev/mobile-r02-acceptance/verification.md`.
  User explicitly deferred the real update feed to R92; R02's notice behavior is
  implemented. R03 is complete; confirmation layout/state, consequence copy and
  explicit chat-composer discard are implemented. Native checks pass;
  user approved 2026-10-25 with automatic Keep highlight removed. Evidence: `docs_dev/mobile-r03-acceptance/verification.md`.
  R11 is current; appearance approved 2026-10-25. Full/short/reduced entry,
  auth-return hold, native states, hardware-key skip and live offline startup pass.
  Live notification/auth handoff remains open. Evidence:
  `docs_dev/mobile-r11-acceptance/verification.md`. Finish R11 before R12.
  R01–R03 lifecycle and the user's repeated/blank crash-popup fix landed in PR #10.
  R11 external entry/launch timing continuation and fresh standalone APK evidence
  are recorded in `docs_dev/mobile-entry-routing/verification.md`; preceding
  shell evidence remains in `docs_dev/mobile-foundation-lifecycle/verification.md`.
  Earlier capture fixes
  remain recorded in `docs_dev/mobile-capture-fixes/verification.md`.
  Current capture draft recovery and R31 folder motion continuation are recorded
  in `docs_dev/mobile-capture-recovery/verification.md` and
  `docs_dev/mobile-folder-motion/verification.md`. Retain the folder open/close
  animations; the user explicitly approved their appearance. Broader board
  acceptance remains open.
  Larger R31–R33 prototype batch: `docs_dev/mobile-project-flow/verification.md`.
  User selected W301's custom-colour/SVG/image behavior, separated into mobile
  sheets. Retain custom colour controls and native SVG/raster picker workflows.
  Previous R01/R02/R03 verification remains in
  `docs_dev/mobile-audit-followup/verification.md`. Preserve the remaining audit
  boundaries; the full mobile rewrite is not accepted.
- Active unit: standalone Brief database/auth and mobile rewrite from `R00-index`.
  The legacy Brief database was reset at the user's request; Ping and `cellar/`
  remain untouched. Current evidence and unfinished acceptance criteria live in
  `docs/implementation.md`. Google/GitHub providers are configured and browser-verified; Google remains in testing mode.
  MCP work is documentation only; do not call Cellar MCP or implement a Brief MCP
  server unless the user changes that instruction. Do not ask questions while the
  user is away; preserve missing external configuration as explicit placeholders.

## When unsure

Check `design/` subfolders first, then this file. If still unclear and the choice is
reversible, pick the sensible default and say so in the PR. Ask the user only for
unresolved ambiguity that materially changes the work, missing credentials, or anything
destructive.
