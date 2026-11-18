# Brief implementation tasklist

Backlog review for project `p-08807b2a`, 5 November 2026. Based on the active Brief queue and the code on `origin/main` at `c27d3e2`. Code presence is not proof of deployment or device behavior. Brief statuses were left as recorded; the short IDs below trace work back to its original entries.

Start with sections 1 and 2. Section 3 is the recommended order for subsequent mobile/web features; section 4 can start once section 2 passes. The Claude-only mod is the final task. **Added to roadmap** marks new work proposed here. **Note added in Brief** marks an original brief that now carries a clarification.

## 1. Finish the monorepo by creating a shared app elements project

Monorepo conversion `cf7c5379` is complete as of 12 November 2026. The five linked
npm workspaces (`mcp`, `mobile`, `web`, `packages/core`, `packages/ui`) pass workspace
typecheck/lint and 264 root/web/MCP tests. Remaining shared UI migration stays open
under the dedicated visual-alignment Brief `9cd45a8c` and the checklist below.

- [x] **Baseline the existing workspace** (`cf7c5379`). **Added to roadmap.** Root npm workspaces already cover web, mobile, MCP and `packages/*`. Keep the existing layout and release commands initially. Record clean-install, typecheck, test, web build, extension build and Android build results; capture the same sample project, brief and inbox states on both clients. If the Android crash reproduces as a blocker in this baseline, fix it before migrating the affected surface.
  - **Baseline evidence (5 November 2026, app code at `c27d3e2`).** Clean install, workspace typecheck and lint, root tests, web tests (147), MCP tests (4), web production build, extension build and Expo web export passed. The root installer fixtures needed filesystem access outside the sandbox on this Windows host.
  - **Android build passed.** Ran `gradlew.bat :app:assembleDebug` with the installed SDK and a per-command JDK override because the local Gradle setting pointed to a missing Android Studio runtime. The APK is at `mobile/android/app/build/outputs/apk/debug/app-debug.apk`.
  - **Web and Android smoke check passed.** The live web app and installed Android app (0.1.0) showed the same sample project, its five Up next items, the same brief detail and status, and matching Inbox totals and sample rows. This used the existing phone installation. The locally built debug APK was verified separately by Gradle.
- [ ] **Create `packages/ui` (`@brief/ui`)** (`cf7c5379`, `35dacece`). Treat actual app elements as a workspace project with its own public exports and a catalog. Inventory duplicate elements and decide which behavior and appearance should match. Start with tokens, icons, accessibility names and variants, then implement real reusable buttons, badges, fields, brief rows, project tiles and empty states. Share props and behavior; use web and native renderers where focus, touch, lists or navigation differ. Keep domain rules in `@brief/core` and routing, storage and device APIs in the apps.
- [ ] **Prove the boundary on one slice, then migrate**. **Added to roadmap.** Use project tile + state badge on both web and mobile. Document the changed element, location and states in the catalog: default, selected, focus/pressed, disabled, loading, empty and error as applicable. Confirm browser keyboard and native touch behavior, build both targets from a clean install, and remove the duplicate implementation once both use the package. Then migrate capture, project/brief views and inbox in slices. Add new UI to the shared project when it has a second consumer; keep the future desktop client out of this migration.
  - **First extraction.** Web and Android project tiles use `@brief/ui` for the pin and glitch count indicators. The shared component hides the pin for unpinned projects and the count when it is zero. Each client supplies its existing artwork, indicator styles and interaction handling.
  - **Brief detail.** The state badge shares its label and action contract through `@brief/ui`. Web keeps its pending-question and unread-debrief lanes. Android passes the brief's stored state and uses its native chip.
  - **Capture, Projects and Inbox.** Both clients share the kind picker selection, the project debrief action label and the Inbox empty state. Each client supplies its own controls and navigation.
  - **Workflow controls.** Both clients share the project capture prompt, answer action labels, and Inbox sort labels. Android project capture also uses the shared kind picker. Free-text questions display an answer action without a choice count.
  - **Review page.** The web component catalog at `/components` renders the shared elements with sample data, including tile variants, brief statuses, Capture kinds, debrief visibility, project capture, answer variants and Inbox states.

## 2. Stabilize and polish mobile and web

- [x] **Sync mobile captures immediately** (`1d990f03`, `fd25f89`). The installed ARM64 build synced a plain drop in 428 ms with Undo still available. Device and controller checks cover Undo, offline and restart recovery, rapid drops, text, notes, pictures and project filing. See [verification](../docs_dev/mobile-drop-sync/verification.md) and [PR #40](https://github.com/MichalDakowicz/brief/pull/40).
- [ ] **Fix the project page jump** (`38b1f083`). Reproduce adding a brief while scrolled in each project view. Check capture focus, list identity and live sync reconciliation. Preserve viewport and focus on create, remote echo and failed save.
  - Web restores focus to the collapsed capture button without scrolling. Android keeps the project list mounted while composing. Scrolled capture and live sync still need an end-to-end check.
- [ ] **Triage the Android crash** (`ba2e4f28`). The report points to a native text measurement offset outside the line. Record build/OS, reproduce with long and multiline content and selection, and map the native stack if possible. Verify any fix on the affected surface and Android build. The existing stale crash report fix covers a different symptom.
- [ ] **Finish project visuals** (`e78d099d`, `c16ddabe`, `94729563`). Align the bottom-right folder fold on both renderers; add original/black/white SVG appearance controls to create and edit, with saved appearance and preview parity. Android already has an animated launch lockup and typing cursor; verify what remains for the sign-in page itself, including the persistent blinking caret and web parity. Honor reduced motion and keep sign-in usable during the animation.
  - Folder tiles share the bottom-right fold geometry across web and Android. The catalog previews the fold in both folder states.
- [x] **Add an editable project overview** (`da8fe0f7`). The overview is a short summary saved on the project and shown below the header. Status counts belong in Figures (`262ab3e6`).
- [ ] **Gate desktop on a mobile/web release**. **Added to roadmap.** Verify sign-in, capture and editing, attachments, project views, inbox questions and live sync against the same account and seeded project. Cover restart, reconnect and failed saves. Release and smoke-test the live web build and an installable Android build; use an emulator where possible and verify the affected device when available. New product experiments below can follow without delaying this gate.

## 3. Build on the stable mobile and web foundation

- [ ] **Promote inbox briefs to projects** (`905fd313`). Preview the title, target shelf and child briefs from source lines. Define where a renamed source and its attachments go; make the write atomic and retry safe.
- [ ] **Finish document support** (`b46ddc15`, `e84f8eb2`). Build file upload/download alongside existing URL and path references, including attachment during capture. Then add a Markdown editor with draft recovery and side-panel/fullscreen transitions on web and an equivalent return path on mobile.
- [ ] **Build one durable tasklist per brief** (`448ced33`, `f56f55f7`). Merge these overlapping requests into one implementation. Ship ordered, editable steps with status and stable IDs on web, mobile and MCP. Verify that agent updates and user edits reconcile; chat plans can link to these steps.
- [ ] **Add project activity and memory** (`33f1dcbf`, `161e9675`). Define a project-scoped timeline building on per-brief history. Add versioned memory with authorship and revision history accessible from both clients, and scoped MCP read/edit operations. Then add a handoff prompt using the tasklist, open questions, decisions and verification state (`43b06bf5`).
- [ ] **Export briefs and projects** (`74df0ed6`). Use a shared, versioned snapshot for JSON, plain text and Markdown. Define which notes, attachment references, history and memory are included; keep private runtime settings and credentials out. Use that snapshot to generate the Claude Design prompt from a user-supplied product description and selected briefs (`bd6c30aa`).
- [ ] **Add MCP checkout coordination** (`35df92cb`). Existing claims and `brief_orient` expose activity. Add checkout-level occupancy with stale-session handling so a second agent can identify a collision and choose an isolated worktree. Exercise two agents claiming different briefs against the same checkout.
- [ ] **Add deduplicated crash intake** (`c6c957ac`). Build on the existing local crash capture. Start with user-approved, redacted reports; fingerprint the failure by normalized stack/platform and group repeats with counts and build versions. Keep automatic reporting configurable. Treat the USB-only keep-awake toggle (`fbe73d60`) as optional Android developer tooling; unplugging must restore normal sleep.
- [ ] **Add subapps to a parent app** (`fc040f10`). **Note added in Brief.** Represent distinct deliverables under one app: Brief is the parent, and mobile, web and desktop are its subapps. Keep a parent overview and allow work to be associated with the relevant subapp so each has a useful view. Start with the Brief example; preserve existing shelves, folders and project links.
- [ ] **Add a per-project env vault** (`af8ea673`). **Note added in Brief.** In project settings, let the user save and recover environment keys on a new device. Store encrypted values in Supabase with encryption keys managed separately from the stored ciphertext. Require a fresh sign-in to unlock the vault; one unlock covers all projects the user can access in that session for five minutes, then the server requires reauthentication. Verify cross-device recovery, expiry, project access, and that plaintext stays out of ordinary sync, logs, exports and MCP.

## 4. Start the desktop client after the release gate

- [ ] **Ship a desktop MVP**. **Added to roadmap.** Use `design/desktop` for window, tray, setup and capture. Reuse the web renderer and shared app elements where feasible. Ship install, sign-in, project/brief navigation, capture and updates first. Separate the installable client from Desk's host/executor so the client can be tested independently.
- [ ] **Let each PC register its project work folder** (`447f01bb`). **Note added in Brief.** Name the PC and record a separate checkout path for each project on that PC. Let users set or update it on each machine and show the active PC and folder before running work. Keep paths on other PCs intact when one changes. Verify that two named PCs can use different paths for the same project, and show a setup prompt if the active PC has no valid path.
- [ ] **Prove one local Desk host, then extend jobs** (`054bc407`, `2246c7b8`). Verify the existing paired-PC controls against a real executor and host acknowledgments. Then add phone-triggered release APK builds, progress, cancellation, signed artifact delivery and failure recovery. Keep the active claim untouched. Add SSH hosts only after the local flow works and the intended host is reachable, provisioned and explicitly paired. Backend self-hosting alone does not prove Desk host readiness.
- [ ] **Improve agent chat once real runs work** (`b04dd177`, `cd7cfcbf`, `91f03810`). Build the reference info panel around outputs, created tasks and sources. Try structured rich responses with Markdown fallback; sandbox any HTML previews and restrict their capabilities. Add the Brief badge inside Brief chat first and treat external host chrome as an integration question.
- [ ] **Try separate AI account profiles** (`fbcb24ed`). Prove isolated credential profiles before routing two chats to different AI accounts.

## What the backlog already covers

The non-archived queue contained 31 open items, one doing, no blocked, 89 done and one parked. The plan omits the done and parked records as implementation work. A few boundaries matter when reviewing the open records:

| Already present or recorded complete | Work still tracked |
| --- | --- |
| npm workspaces, a shared core package and separate web/mobile apps | A shared project for the actual app elements, a migration and parity checks |
| Claude Code MCP and skill setup; project orientation shows active claims | A separate Claude mod only if it has a distinct purpose; checkout collision detection |
| URL/path attachments and MCP document references; per-brief history | Uploaded files, capture-time attachment and editing; whole-project history and memory |
| Local crash capture and stale report dismissal | Android crash reproduction and deduplicated report delivery |
| Desk controls, an older remote-start item recorded done, and desktop design boards | An installable desktop Brief client and verified host support for new jobs |
| Every Shelf grouping is recorded done and merged in `c27d3e2` | Status grouping inside the current project's new overview |

## Final task

- [ ] **Build the Brief display mod for the Claude app** (`ae58d46f`) — **for Claude only**. **Note added in Brief.** Use Claude's mod interface to display Brief data in the Claude app, building on the existing MCP connection. Start with one useful view, such as a brief card with status and project context.

## Resume prompt

```text
Resume the Brief implementation roadmap for project p-08807b2a from docs/implementation-tasklist.md.

Read AGENTS.md and the roadmap. Check the linked Brief entries, including their notes and claims, and compare the first unchecked task with the current code and open PRs. Pick the first task whose prerequisites are satisfied and work it through verification. Record what passed and what still needs evidence. Leave blocked tasks unchecked and say what would unblock them.

Use one descriptive branch for the batch. Release and verify affected components using the repository workflow, then push and open a PR for review. Update the roadmap and relevant Brief entries with the outcome and the next actionable task. Keep desktop behind the mobile and web release gate and leave the final Claude-only task for Claude.
```
