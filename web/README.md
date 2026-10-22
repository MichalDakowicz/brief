# Brief web

Standalone React/Vite app, built from the final `design/web/` canvases and the approved phone behavior they reference. It does not import Cellar or the mobile UI.

## Run

Use Node 22.20 or newer. From the repository root:

```sh
npm ci
npm run web
```

Open http://127.0.0.1:5173. Put `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in the root ignored `.env`; existing `EXPO_PUBLIC_SUPABASE_*` names also work. See `web/.env.example` for variable names. The client rejects any Supabase host except the dedicated Brief project.

Add the exact origin's `/auth/callback` and `/reset` URLs to the Brief Auth redirect allowlist before testing OAuth or email recovery. Port 5173 has not been registered by this branch. Public credentials are bundled; service credentials must never be passed to Vite.

Development-only `?preview=design` loads isolated canvas fixtures. Its data and outbox use a separate account namespace, with no backend writes. Production builds cannot enable it.

## Checks

```sh
npm run test:web
npm run typecheck --workspace @brief/core
npm run lint --workspace @brief/core
npm run lint --workspace @brief/web
npm run build:web
npm run extension --workspace @brief/web
```

The extension package appears in ignored `web/.tmp/extension`. Load that directory as an unpacked Chrome/Edge extension. It captures through an authenticated Brief tab and retains its local outbox while that tab is unavailable. To target another deployment, set `BRIEF_WEB_ORIGIN` before building. Its default origin is http://127.0.0.1:5173. Full extension installation and browser lifecycle verification remain open.

`node web/scripts/verify-backend.mjs PATH_TO_ENV` is an optional integration check. It needs the dedicated project's public credentials plus a service credential, creates a disposable verification account, exercises actions through its ordinary authenticated client, and deletes that account in `finally`. Never run it against another project.

## Structure and status

`packages/core` contains typed data, tokens, logo timing, and pure rules. `web/src/data` owns account-scoped IndexedDB cache, durable mutations, private attachments, and realtime refresh. Feature folders contain the separate web UI.

Connected screens and stored actions exist across every main section. This is not yet full acceptance of every canvas state. See [the implementation ledger](../docs/web-implementation.md) for tested flows, missing host contracts, and remaining visual/interaction work. Do not merge or publish as a completed design implementation until those criteria pass.
