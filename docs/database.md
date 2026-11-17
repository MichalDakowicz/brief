# Brief database

## Identity and reset

The current Brief backend is self-hosted at `brief-api.dakowicz.xyz`, in Docker
container `sb-brief-db` on the SSH host `home-server`. Check the configured API host
and verify project `08807b2a-8bac-41e2-a2ca-637e9409c10b` before any mutation.
The old cloud reference `brcwbinkffupgsebwbpl` remains historical context, not the
current migration target. Never apply Brief migrations to another app's container.

Apply a reviewed, single-transaction migration with
`./scripts/apply-server-migration.ps1 -Migration supabase/migrations/<file>.sql`.
It uses the existing `supabase_admin` table-owner role in `sb-brief-db`, checks
Brief's identity, and commits the change and exact SQL/version in a private
`supabase_migrations.schema_migrations` ledger atomically. A duplicate version fails
before schema changes. No Supabase cloud login is needed.

The server cutover did not include the old cloud migration ledger. The local
ledger starts with migration `20261113000000`; existing older schema is the
cutover baseline. Do not run a CLI push that tries to replay all historical
migrations, particularly the one-time legacy reset below.

On 21 October 2026 the user explicitly requested a reset first. The verified Brief project still contained Drinking Buddy tables and five accounts. Migration `20261021154208_reset_legacy_brief.sql` removed the legacy public schema and those accounts. Storage was empty. Verification returned zero public tables and zero auth users before the new schema was applied. This reset is a one-time destructive operation, not a routine startup script.

The original cloud database reset stalled during connection. It was stopped and
the versioned SQL was applied through the authenticated Management API instead.
This describes the October cloud setup only; use the server workflow above now.
Never rerun the reset on a populated Brief installation.

## Model

| Area | Tables | Rules |
| --- | --- | --- |
| Account | `profiles`, `user_settings` | Dedicated Supabase Auth identity, no Ping profile dependency |
| Filing | `shelves`, `folders`, `projects` | Account-owned hierarchy; nullable brief project means inbox |
| Work | `briefs`, `brief_lines`, `questions`, `brief_docs`, `brief_history` | First line stays a thought; notes append; settled questions remain readable |
| Chats | `chats`, `chat_briefs`, `chat_messages`, `approvals` | Project/folder context; fixed agent after first message; explicit approval per command |
| Desk | `pcs`, `trusted_folders` | Account pairing, host-reported capabilities, trusted local paths |
| Preferences | `recipes`, `rules` | Kind instructions and scoped rules, independent of Ping |
| Media | `attachments`, private `brief-files` storage bucket | Owner UUID is the first path segment; signed access only |

States are `open`, `doing`, `blocked`, `done`, `parked`. The UI names them up next, on it, needs you, finished and parked. Archive is separate; search includes it. Importance is a mark, never an ordering rule. A project drop files its briefs back to inbox, preserving their notes and questions.

Folder membership has a deferred composite `(user_id, shelf_id, folder_id)` foreign key. Moving a folder updates all its projects in the same transaction through an invoker trigger, regardless of folder size. RLS still applies; moving to another account's shelf fails. Ungroup removes the folder association while keeping its projects. Dropping a shelf removes its projects and returns their briefs to the inbox.

## Isolation

Every exposed table has RLS. Policies compare the session user to `user_id`; profiles use their primary key. Composite parent foreign keys include `user_id` so an owner cannot attach their row to another account's project, brief, chat or PC. Explicit grants expose only needed operations. Anonymous callers receive no application table grants.

History writes happen in a private trigger function and are read-only to clients. Signup bootstrap runs as a private trigger because a new auth identity has no application session yet. It creates only that identity's profile and first shelf. Both functions have an empty search path and no PUBLIC execute grant. User metadata supplies a display name only, never authorization.

Questions serialize against their brief and derive blocked state from unresolved questions. Answer choices must be a subset of the offered labels. An answered question cannot also be dismissed. Chat agent changes after the first message fail in the database.

Storage is private. Upload, read, replace and remove all require the matching user path. The bucket accepts files up to 50 MiB; clients validate allowed type and purpose before upload. Deleting an attachment row must also schedule object cleanup; SQL row deletion alone is not file deletion.

RLS establishes account ownership; it does not prove that a local folder was trusted on the PC or that a screen-control request received host consent. The host must validate those capabilities independently on every command. A database row alone never grants OS access.

## Verification

Run migration rollback tests and real two-account API tests before release. Check cross-owner parents, anonymous access, note/history preservation, final-answer unblock, agent lock and private storage. Run `supabase db advisors --linked --type security` after each schema unit. Advisor success is a security check, not evidence that every app flow works.
