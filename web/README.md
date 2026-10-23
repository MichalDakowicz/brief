# Brief web

Standalone React/Vite app, built from the final `design/web/` canvases and the approved phone behavior they reference. It does not import Cellar or the mobile UI.

## Run

Use Node 22.20 or newer. From the repository root:

```sh
npm ci
npm run web
```

Open http://127.0.0.1:5173. Put `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in the root ignored `.env`; existing `EXPO_PUBLIC_SUPABASE_*` names also work. See `web/.env.example` for variable names. The client rejects any Supabase host except the dedicated Brief project.

Production Firebase callback/reset URLs are registered in Brief Auth. For local OAuth or recovery, register the exact local origin's `/auth/callback` and `/reset` URLs first. Port 5173 remains unregistered. Public credentials are bundled; service credentials must never be passed to Vite.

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

## Firebase Hosting

Live web app: https://debriefit.web.app (also https://debriefit.firebaseapp.com).

From the repository root, `npm run deploy:web` builds the React app and publishes only Hosting site `debriefit` through Firebase CLI. `firebase.json` serves `web/dist`, rewrites application routes to the SPA entry, revalidates HTML, disables service-worker caching, and caches hashed assets immutably. The CLI must be signed into an account with access to this project. Environment credentials stay in the ignored root `.env`.

Brief Supabase uses `https://debriefit.web.app` as its Site URL. Both Firebase domains' exact root, `/auth/callback`, and `/reset` URLs are allowed, alongside existing native/mobile-preview redirects. Port 5173 callbacks remain unregistered.

## Structure and status

`packages/core` contains typed data, tokens, logo timing, and pure rules. `web/src/data` owns account-scoped IndexedDB cache, durable mutations, private attachments, and realtime refresh. Feature folders contain the separate web UI.

Connected screens and stored actions exist across every main section. This is not yet full acceptance of every canvas state. See [the implementation ledger](../docs/web-implementation.md) for tested flows, missing host contracts, and remaining visual/interaction work. The current checkpoint is deployed for review at the user's request. Do not mark the full design implementation complete until those criteria pass.
