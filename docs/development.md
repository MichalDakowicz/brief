# Running and verifying Brief

Install from the repository root with `npm ci`. Copy only `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` from root `.env` into `mobile/.env`. Keep service-role and provider credentials out of that file. Google/GitHub setup is complete; `.env.example` keeps empty credential names for other environments. Run the exported preview on an allowed OAuth origin with `$env:PORT='8081'; node scripts/serve-preview.mjs` in PowerShell.

`npm run mobile` starts Expo. `npm run web --workspace @brief/mobile` opens the mobile web preview on port 8081. This is a phone-width preview of the native app, not the future standalone web app. `npm run build` exports it; `node scripts/serve-preview.mjs` serves the export on port 8092 for browser verification. Email sign-in works on that preview; OAuth callbacks use the canonical 8081 redirects in `auth.md`.

## Checks

- `npm run typecheck` — strict TypeScript.
- `npm run lint` — Expo/React hooks lint.
- `npm run test:mcp` — MCP SDK handshake, tool discovery, HTTP/auth errors, path scoping and mutation forwarding.
- `node scripts/verify-mcp.mjs` — live 23-tool MCP workflow, two-account isolation, claim races, replay protection, app/chat answers, pictures and token revocation; disposable accounts removed in `finally`.
- `npm test` — capture parsing, draft hydration/route races and offline parent preservation behavior.
- `node scripts/verify-api.mjs` — real two-account auth, atomic writes, RLS, answers, history, pairing, private files and device-login checks against Brief only. Creates disposable, confirmed fixture accounts and deletes them in `finally`. Requires root service-role key; never runs in the client.
- `npx supabase db query --linked --file supabase/tests/ownership.sql` — rollback-only database lifecycle tests.
- `npx supabase db advisors --linked --type all` — live security/performance advisors.

Integration tests must end with `verification fixtures removed`. A green assertion followed by cleanup failure is a failed run. The initial auth cleanup failure was isolated to question-state recalculation under GoTrue's managed role and corrected without giving that role app-table privileges.

## Android

The local Expo module under `mobile/modules/brief-system` supplies the Android home widget, quick tile and local uncaught-crash record. Expo Sharing receives text and pictures. Speech recognition fills the composer and never sends automatically. These need a native build; Expo Go cannot load the custom module.

Run `npx expo prebuild --platform android --no-install` from `mobile/`, then build with the installed JDK/Android SDK. Native generated directories are ignored; source lives in the Expo config, local module and build plugin. `withBriefBuild.cjs` selects CMake 3.31.6 and a shorter workspace-local staging path because the SDK's older Ninja failed on Windows codegen paths. It does not change Windows registry settings.

ARM64 debug and standalone release-variant builds passed on 21 October 2026. Device verification uses the bundled standalone APK, rebuilt and reinstalled after source changes; it does not depend on Metro or Expo Go. A connected-phone cold-launch recording confirms the expanded logo viewport, complete chevron flight, vertical typing cursor spacing, larger resting lockup and QR login glyph. Filtered Brief process error logs were empty. Widget placement, camera approval, share intent delivery, OS permissions, microphone behavior, background execution and system navigation still require physical acceptance. Build success alone does not satisfy those criteria.

Preview APKs under `artifacts/` or generated Android output use development signing, not a store release key. Do not publish them as production releases. The launcher uses the approved vector mark; native launch is plain ink with a transparent splash icon, followed by the animated in-app logo. Production signing, a dedicated notification asset, legal pages, SMTP and push credentials remain separate release setup. Google/GitHub are configured and browser-verified; Google production audience and physical native callback testing remain release checks.

## Persistence and isolation

Native auth tokens use SecureStore. Account drafts, snapshots and outbox batches use private application files with a last-complete backup; web preview uses IndexedDB. This avoids AsyncStorage row limits for image drafts. A drop is acknowledged locally only after its batch is durable. Uploads are replayed before their metadata in the same batch; SQL changes apply atomically. Stable IDs make replay idempotent.

Every cache/outbox/draft key includes the account ID. Incoming OS shares are an explicit pre-sign-in queue, limited to ten, and stay until filed. Signing out clears widget contents; it does not move another account's drafts into the next account. Tokens and queued file contents are never written into repository files.

Brief/line/project/shelf/folder destructive changes enter the durable outbox as held batches. The local overlay hides them immediately; the server receives them only after the undo toast settles. Undo removes the held batch, restoring current server data and its children. A restart reoffers the held change with a fresh window; account switches clear its toast and leave its journal for that same account's next login. A second undo settles the first, matching R02. This does not yet make the inverse callbacks for filing/archive/capture durable across restart.

## Remaining infrastructure

The new database is not connected to the old Cellar/Ping host. A Brief desktop host must advertise agents, models, trusted folders, commands, usage, builds and local screen/preview capabilities, consume queued chats and stop requests, and enforce its own OS consent. Database ownership is not host consent. Until that host exists, queued work must remain queued; no simulated completion, usage percentage or screen-control success is acceptable.

Foreground question notifications use Expo Notifications once permission is granted. Reliable notifications while the app is closed still require a configured push provider and delivery service. Do not describe foreground realtime delivery as working background push.

`npm audit` currently reports upstream Expo/Metro toolchain advisories. The compatible automatic fix does not clear them; the suggested forced fix downgrades Expo to an incompatible major and was not applied. This preview is not a production release.
