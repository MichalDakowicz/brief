# Self-hosted Brief backend

Brief can run on the home server instead of hosted project `brcwbinkffupgsebwbpl`. The hosted project was only read during the move and still holds its data. Cutover of the apps is a separate decision.

## Endpoints

| Use | URL |
| --- | --- |
| Public API (HTTPS, Cloudflare tunnel) | `https://brief-api.dakowicz.xyz` |
| LAN API | `http://192.168.100.6:8003` |
| Auth callback (Google and GitHub redirect URI) | `https://brief-api.dakowicz.xyz/auth/v1/callback` |

Stack `brief` lives in `~/supabase-hosting/projects/brief` on `192.168.100.6`, created with the server's `create-project.py` (compose project `sb-brief`, API port 8003). Studio, Postgres, GoTrue, PostgREST, Realtime, Storage, Edge Functions and Envoy run as in the other stacks (`main`, `ping-data`, `mnemo`), which this move did not touch. Secrets (JWT secret, anon and service-role keys, DB and dashboard passwords, OAuth secrets) live only in that directory's `.env` (mode 600).

Public routing: `brief-api.dakowicz.xyz` is an ingress rule in `~/supabase-hosting/public-gateway/tunnel.yml` and a server block in `default.conf` proxying to `192.168.100.6:8003`. Backups of both files are next to them as `*.before-brief`. After editing `tunnel.yml`, `sudo systemctl restart cloudflared` is needed.

## What was moved

- Schema: migrations in `supabase/migrations/` applied in order, except `20261021154208_reset_legacy_brief.sql`, which is a one-time wipe of the old hosted project and must never run on the new server.
- Data: `public` and `private` (agent tokens, device logins, PC pairing) tables plus `auth.users` and `auth.identities`, loaded with `session_replication_role = replica` so the signup trigger did not create duplicate profiles. Row counts per public table matched the hosted project; RLS is enabled on every public table.
- Storage: bucket `brief-files` (private, 50 MiB limit) created by migrations; all 9 objects copied under the same paths. Object IDs are new; paths are unchanged.
- Edge functions: `supabase/functions/device-login` and `supabase/functions/mcp` copied to `volumes/functions/`. The MCP function refuses to start unless `SUPABASE_URL`'s host equals `BRIEF_SUPABASE_HOST` (default: the hosted Brief host); the stack sets it to `api-gw`.
- Auth: Site URL and redirect allow list copied from `supabase/config.toml`; Google and GitHub enabled in GoTrue through `GOOGLE_*` and `GITHUB_*` variables in the stack `.env`.

Pending: migration `20261031120000_brief_project_artwork.sql` (project artwork) must be applied to this server when it lands on `main`:

```bash
ssh michu@192.168.100.6 'docker exec -i sb-brief-db psql -U supabase_admin -d postgres -v ON_ERROR_STOP=1' < supabase/migrations/20261031120000_brief_project_artwork.sql
```

Verified over the public URL after the move: GitHub sign-in returned the existing account (662 briefs visible, anonymous sees none), `apply_changes` upsert and delete worked as that user, and a stored file was readable.

## OAuth

- Google: a new project `Brief` with its own consent screen (External, Testing) and web client `Brief self-hosted`, authorised redirect URI as above. Only listed test users can sign in until the app is published.
- GitHub: the existing `brief` OAuth app has the new callback added next to the hosted one, so both backends work during the transition. Remove the hosted callback after cutover.

## Client variables

Names only; values come from the stack `.env` (`ANON_KEY`, public URL above).

| App | Variables |
| --- | --- |
| Web | `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` |
| Mobile | `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY` |
| Tooling | `SUPABASE_SERVICE_ROLE_KEY`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` |

The URL is `https://brief-api.dakowicz.xyz`. The anon key is the stack's `ANON_KEY`. Service-role keys never ship in an app.

## Cutover

1. Re-run the data copy right before switching, so rows written on the hosted project since the first copy are included (stop writes first, or accept a short freeze).
2. Apply any migrations newer than `20261026120422`.
3. Put the new URL and anon key in the web and mobile env files, rebuild web and the Android APK, and verify sign-in with GitHub and Google on both.
4. Mint a new Brief MCP token if agents point at the new endpoint.
5. Keep the hosted project untouched until the apps run on the new server for a while; only then pause it.

## Remaining operations

- Backups: the server's `backup.py` and `supabase-backup.timer` cover existing stacks; add `brief` to them.
- Google consent screen stays in Testing mode; publish it, or keep adding test users.
- Email confirmation and password reset need SMTP in the stack `.env` (`SMTP_*`); it is empty now.
- Realtime, Studio and the DB are not exposed publicly; only `/auth`, `/rest`, `/graphql`, `/storage`, `/realtime` and `/functions` under `/v1` are routed by the gateway.
