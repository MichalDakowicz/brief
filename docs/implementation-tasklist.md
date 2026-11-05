# Brief implementation tasklist

Backlog review for project `p-08807b2a`, 5 November 2026. Based on the active Brief queue and the code on `origin/main` at `c27d3e2`. Code presence is not proof of deployment or device behavior. Brief statuses were left as recorded; the short IDs below trace work back to its original entries.

Start with sections 1 and 2. Section 3 is the recommended order for subsequent mobile/web features; section 4 can start once section 2 passes. Entries awaiting clarification should stay out of implementation until their scope is confirmed.

## 1. Finish the monorepo by creating a shared app elements project

- [ ] **Baseline the existing workspace** (`cf7c5379`, added prerequisite). Root npm workspaces already cover web, mobile, MCP and `packages/*`. Keep the existing layout and release commands initially. Record clean-install, typecheck, test, web build, extension build and Android build results; capture the same sample project, brief and inbox states on both clients. If the Android crash reproduces as a blocker in this baseline, fix it before migrating the affected surface.
- [ ] **Create `packages/ui` (`@brief/ui`)** (`cf7c5379`, `35dacece`). Treat actual app elements as a workspace project with its own public exports and a catalog. Inventory duplicate elements and decide which behavior and appearance should match. Start with tokens, icons, accessibility names and variants, then implement real reusable buttons, badges, fields, brief rows, project tiles and empty states. Share props and behavior; use web and native renderers where focus, touch, lists or navigation differ. Keep domain rules in `@brief/core` and routing, storage and device APIs in the apps.
- [ ] **Prove the boundary on one slice, then migrate** (added). Use project tile + state badge on both web and mobile. Document the changed element, location and states in the catalog: default, selected, focus/pressed, disabled, loading, empty and error as applicable. Confirm browser keyboard and native touch behavior, build both targets from a clean install, and remove the duplicate implementation once both use the package. Then migrate capture, project/brief views and inbox in slices. Add new UI to the shared project when it has a second consumer; keep the future desktop client out of this migration.

## 2. Stabilize and polish mobile and web

- [ ] **Fix the project page jump** (`38b1f083`). Reproduce adding a brief while scrolled in each project view. Check capture focus, list identity and live sync reconciliation. Preserve viewport and focus on create, remote echo and failed save.
- [ ] **Triage the Android crash** (`ba2e4f28`). The report points to a native text measurement offset outside the line. Record build/OS, reproduce with long and multiline content and selection, and map the native stack if possible. Verify any fix on the affected surface and Android build. The existing stale crash report fix covers a different symptom.
- [ ] **Finish project visuals** (`e78d099d`, `c16ddabe`, `94729563`). Align the bottom-right folder fold on both renderers; add original/black/white SVG appearance controls to create and edit, with saved appearance and preview parity. Android already has an animated launch lockup and typing cursor; verify what remains for the sign-in page itself, including the persistent blinking caret and web parity. Honor reduced motion and keep sign-in usable during the animation.
- [ ] **Add a shared project overview and grouping** (`da8fe0f7`, `262ab3e6`). Add the quick overview to both clients. Confirm which cross-project status view the grouping brief refers to, then group by project inside its Finished/Doing/Not started sections; preserve shelf order, filters and pinned behavior. Existing state sections and shelf grouping cover related cases only.
- [ ] **Gate desktop on a mobile/web release** (added). Verify sign-in, capture and editing, attachments, project views, inbox questions and live sync against the same account and seeded project. Cover restart, reconnect and failed saves. Release and smoke-test the live web build and an installable Android build; use an emulator where possible and verify the affected device when available. New product experiments below can follow without delaying this gate.

## 3. Build on the stable mobile and web foundation

- [ ] **Promote inbox briefs to projects** (`905fd313`). Preview the title, target shelf and child briefs from source lines. Define where a renamed source and its attachments go; make the write atomic and retry safe.
- [ ] **Finish document support** (`b46ddc15`, `e84f8eb2`). Build file upload/download alongside existing URL and path references, including attachment during capture. Then add a Markdown editor with draft recovery and side-panel/fullscreen transitions on web and an equivalent return path on mobile.
- [ ] **Build one durable tasklist per brief** (`448ced33`, `f56f55f7`). Merge these overlapping requests into one implementation. Ship ordered, editable steps with status and stable IDs on web, mobile and MCP. Verify that agent updates and user edits reconcile; chat plans can link to these steps.
- [ ] **Add project activity and memory** (`33f1dcbf`, `161e9675`). Define a project-scoped timeline building on per-brief history. Add versioned memory with authorship and revision history accessible from both clients, and scoped MCP read/edit operations. Then add a handoff prompt using the tasklist, open questions, decisions and verification state (`43b06bf5`).
- [ ] **Export briefs and projects** (`74df0ed6`). Use a shared, versioned snapshot for JSON, plain text and Markdown. Define which notes, attachment references, history and memory are included; keep private runtime settings and credentials out. Use that snapshot to generate the Claude Design prompt from a user-supplied product description and selected briefs (`bd6c30aa`).
- [ ] **Add MCP checkout coordination** (`35df92cb`). Existing claims and `brief_orient` expose activity. Add checkout-level occupancy with stale-session handling so a second agent can identify a collision and choose an isolated worktree. Exercise two agents claiming different briefs against the same checkout.
- [ ] **Add deduplicated crash intake** (`c6c957ac`). Build on the existing local crash capture. Start with user-approved, redacted reports; fingerprint the failure by normalized stack/platform and group repeats with counts and build versions. Keep automatic reporting configurable. Treat the USB-only keep-awake toggle (`fbe73d60`) as optional Android developer tooling; unplugging must restore normal sleep.

## 4. Start the desktop client after the release gate

- [ ] **Ship a desktop MVP** (added). Use `design/desktop` for window, tray, setup and capture. Reuse the web renderer and shared app elements where feasible. Ship install, sign-in, project/brief navigation, capture and updates first. Separate the installable client from Desk's host/executor so the client can be tested independently.
- [ ] **Define device-local folder bindings** (`447f01bb`). Clarify whether this means checkout paths or shelf folders. If it means checkout paths, key bindings by project and device, with an explicit path picker and a missing-path state.
- [ ] **Prove one local Desk host, then extend jobs** (`054bc407`, `2246c7b8`). Verify the existing paired-PC controls against a real executor and host acknowledgments. Then add phone-triggered release APK builds, progress, cancellation, signed artifact delivery and failure recovery. Keep the active claim untouched. Add SSH hosts only after the local flow works and the intended host is reachable, provisioned and explicitly paired. Backend self-hosting alone does not prove Desk host readiness.
- [ ] **Improve agent chat once real runs work** (`b04dd177`, `cd7cfcbf`, `91f03810`). Build the reference info panel around outputs, created tasks and sources. Try structured rich responses with Markdown fallback; sandbox any HTML previews and restrict their capabilities. Add the Brief badge inside Brief chat first and treat external host chrome as an integration question.
- [ ] **Scope the remaining experiments separately** (`fbcb24ed`, `ae58d46f`, `af8ea673`, `fc040f10`). Prove isolated credential profiles before routing two chats to different AI accounts. Define the Claude mod's value beyond current MCP/skill setup. Decide whether env storage is settings or a secret store before implementation. Define subapps through one concrete workflow and compare it with existing shelf/folder grouping before adding a new hierarchy.

## What the backlog already covers

The non-archived queue contained 31 open items, one doing, no blocked, 89 done and one parked. The plan omits the done and parked records as implementation work. A few boundaries matter when reviewing the open records:

| Already present or recorded complete | Work still tracked |
| --- | --- |
| npm workspaces, a shared core package and separate web/mobile apps | A shared project for the actual app elements, a migration and parity checks |
| Claude Code MCP and skill setup; project orientation shows active claims | A separate Claude mod only if it has a distinct purpose; checkout collision detection |
| URL/path attachments and MCP document references; per-brief history | Uploaded files, capture-time attachment and editing; whole-project history and memory |
| Local crash capture and stale report dismissal | Android crash reproduction and deduplicated report delivery |
| Desk controls, an older remote-start item recorded done, and desktop design boards | An installable desktop Brief client and verified host support for new jobs |
| Every Shelf grouping is recorded done and merged in `c27d3e2` | Keep the separate cross-project status grouping request in the plan pending scope clarification |
