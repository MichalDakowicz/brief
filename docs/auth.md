# Authentication and redirects

Brief owns Supabase project `brcwbinkffupgsebwbpl` in `eu-west-1`. Ping uses a different project. No account, session, signing key, provider client or database table is shared.

## Redirect registry

| URL | Configure it in | Purpose |
| --- | --- | --- |
| `https://brcwbinkffupgsebwbpl.supabase.co/auth/v1/callback` | Google authorized redirect URIs; GitHub OAuth application callback URL | Provider returns to Supabase, which validates OAuth before returning to the app |
| `brief://auth/callback` | Supabase Authentication → URL configuration → redirect allow list | Native Google/GitHub PKCE callback and email confirmation |
| `brief://reset` | Supabase redirect allow list | Native password recovery |
| `http://localhost:8081/auth/callback` | Supabase redirect allow list | Local mobile web preview OAuth and email confirmation |
| `http://localhost:8081/reset` | Supabase redirect allow list | Local web password recovery |
| `http://localhost:8081` | Supabase site URL during local development | Explicit local fallback; replace with the actual production origin before release |

The custom scheme is registered in `mobile/app.json`. A development or release build is required to test `brief://` callbacks; Expo Go is not the release callback target. Do not put `brief://` into Google's or GitHub's provider callback field. They return to Supabase's HTTPS callback first.

There is no verified production web domain yet. The designs' `brief.app` is product copy, not evidence that this project owns that domain. Add the real production origin and its `/auth/callback` and `/reset` routes to this registry when hosting is configured. Do not deploy a wildcard callback policy.

## Provider credentials deferred by the user

Google and GitHub activation is intentionally pending. `.env.example` contains empty names, not invented credentials. Put `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET` in root `.env` when available. Never prefix these with `EXPO_PUBLIC_` or put them in mobile env files.

1. Create a Google OAuth web client for Brief, configure consent and test/production audience, and register the HTTPS callback above. Add the client ID and secret to the Brief Supabase Google provider, turn off the legacy `skip_nonce_check` setting, then enable it. The current CLI reports provider client IDs and `skip_nonce_check` as unmanaged; set and verify those provider fields in the dashboard rather than assuming `config push` applied them.
2. Create a dedicated GitHub OAuth app for Brief, register the same HTTPS callback, and put its client ID and secret in the Brief Supabase GitHub provider, then enable it.
3. Set Supabase site URL and redirect allow list from the registry. Keep email confirmation enabled and minimum password length eight.
4. Verify each provider on an actual development build: first account, returning account, browser cancellation, error, cold callback and warm callback. Verify the account appears only in Brief.
5. Test create → email confirmation and forgot password → recovery → new password. Configure production SMTP before relying on delivery; default Supabase mail limits are for testing.

Local `supabase/config.toml` records desired auth behavior. Its provider flags stay false until credentials exist. Do not push that local config blindly to remote: review auth drift first, and preserve unrelated remote configuration.

## Client behavior

OAuth uses the system browser and PKCE. The callback exchanges a single-use code, never accepts a user ID as a session, and rejects unrelated paths/origins. Cancellation returns to sign-in without an error toast. Native refresh tokens use secure storage; the web preview uses browser storage. Session refresh follows app foreground state. Signing out unmounts the account's live state and clears widget contents while preserving server briefs. Account-separated drafts/cache/outbox remain on the device for that account's next sign-in; another account never loads them.

Email is trimmed and lowercased. Sign-in never silently creates an account. Supabase intentionally returns ambiguous invalid-credentials errors; the app must not claim it can distinguish an unknown email from a wrong password. Create and password recovery follow Supabase's anti-enumeration behavior rather than exposing whether an email exists.

Never log callback codes, tokens, passwords or service keys. Mobile receives only the URL and public anon key. The root service-role key is for trusted verification/deployment only.

## Device-code sign-in

The deployed `device-login` Edge Function at `https://brcwbinkffupgsebwbpl.supabase.co/functions/v1/device-login` handles signing a second device into an existing Brief account. This endpoint is not a redirect URL and is not the MCP server.

A signed-in owner opens settings → devices and pairing → sign in a device. The server creates a five-minute QR challenge with a random 256-bit secret; only its hash is stored. The receiving phone scans it and supplies its own 256-bit proof. The owner must approve that particular waiting device. Only then does the server generate a single-use Supabase magic-link verification token, available only to the matching recipient proof. The recipient exchanges it for its own session and acknowledges delivery, clearing the temporary token. Wrong-owner approvals, wrong QR secrets and wrong proofs are rejected. QR possession alone never signs anyone in.

The function has gateway JWT verification disabled because requesting/polling devices are signed out. It manually validates owner JWTs with Supabase Auth for create/status/approve/cancel. Recipient actions instead require the challenge secret or proof. Its database command is service-role-only; private challenge rows have RLS and no browser grants. CORS uses explicit bearer/proof authorization rather than cookies. No credential appears in a redirect URL or logs. Native pending proofs use SecureStore; the browser preview uses session storage.

Real API verification covers anonymous creation rejection, wrong owner/secret/proof rejection, waiting without a token, explicit approval, successful login into the correct account, OTP reuse rejection and acknowledgment cleanup. Camera scanning itself still requires a connected physical phone for acceptance testing.

References: [native deep links](https://supabase.com/docs/guides/auth/native-mobile-deep-linking), [redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls), [PKCE](https://supabase.com/docs/guides/auth/sessions/pkce-flow).
