# Orchestration: project

Rules and testing live in CLAUDE.md; the current goal lives in goal.md.

## Project

- Root: `brief`
- Layout: mobile, web and MCP npm workspaces; shared core and UI packages
- Design source: `design/mobile/`, `design/web/`, `design/desktop/`; each platform's final boards govern its UI
- Task list: `docs/implementation-tasklist.md`; platform acceptance remains in each design implementation task list
- Brief: `08807b2a-8bac-41e2-a2ca-637e9409c10b` (`brief`)
- Regression pass at session start: when stale

## Shipping

- Autonomy: deploy, approved 17 November 2026
- Branch: `fix/mobile-drop-sync`, base `main`, PR: not opened
- Mobile release: build a standalone ARM64 release APK with the existing local Gradle workflow, install and verify over ADB, provide the installable artifact
- Web release when affected: `npm run deploy:web`; smoke-test the hosting URL returned by the existing release workflow
- Leave PRs open for the user to review and merge, per repository instructions
- Migrations, infrastructure and unrelated production data changes are outside this goal

## Models

Separate builder, tester and gap auditor GPT subagents, using the available inherited model; this override was approved 17 November 2026 because the delegation tool does not expose the skill's Claude models

## Open questions

- None for the approved capture-sync goal
- The phone-sharing brief `fc779c46` remains deferred until Desk mode, per its existing user clarification

## Verification

- Checks: workspace typecheck and lint; root, web and MCP tests; mobile web export and web production build
- Follow CLAUDE.md's phone-testing section verbatim for native verification
- Fresh APK required after each code change; inspect screenshots against R21/R22, test all changed capture paths and undo, and inspect Brief-only logs
- Baseline at `1c6f92d`: all checks and both builds pass; Android connected; no open PRs
