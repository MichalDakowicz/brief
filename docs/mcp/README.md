# Brief MCP

**Status: first version implemented and deployed on 26 October 2026.** It mirrors Cellar's 23 tools with the `brief_` prefix against Brief's own database. See [setup and current behavior](setup.md) and [published tools](current-tools.md). Both apps expose token management under settings → agents. No Cellar endpoint or token is reused.

## Earlier proposal: future contract

The remainder of this document and [original tool proposal](tools.md) describe the broader intended Brief API. They are a roadmap, not the first version's advertised behavior. The current implementation retains Cellar's operation names and readable JSON text responses; it does not yet provide general batch filing, chat/host capabilities, stable snapshot cursors, typed error envelopes or versioned writes.

Brief catches thoughts, files them into projects, and keeps the conversation between the user and the agent beside the work. Its MCP server gives an agent the user's own access to that private workspace. It is not a second chat system, a source of authority over repository instructions, or permission to execute commands.

## Identity and connection

Register the server as **`brief`**. Tool names use `brief_`, and user-facing text says **brief**, never entry. The transport is authenticated Streamable HTTP. The endpoint is a deployment setting, to be published only after the Brief server exists; it must belong to Supabase project `brcwbinkffupgsebwbpl`, never Ping's project.

Agent access tokens begin `brf_`, are cryptographically random, displayed once at mint, and stored only as a server-side hash. A token resolves to one Brief account. Revocation takes effect on the next call; every call checks token state before reading data. A token is never a Supabase service-role key and never changes account ownership. Secrets stay out of tool results, URLs, logs and documents.

The app's Agents section explains what a token grants, its label, mint date and last use. Mint and revoke are explicit account actions. The new database and server do not accept old Cellar tokens or names: this is a separate product, not a compatibility bridge to Ping.

## Workspace structure

A shelf contains projects and folders. A folder groups projects; it is not an inbox. A project has a name, optional local checkout path and repository URL. A brief belongs to a project or is unfiled. Unfiled is represented by no project, not a magic project called inbox. The mobile inbox combines unfiled briefs with questions waiting on the user across every project.

A brief keeps its original thought, kind, state, importance, notes, documents, pictures, questions, history and agent report. Adding context appends notes; editing the thought rewrites its first line and preserves history. Importance never changes sort order. Archive hides a brief from normal lists but keeps it searchable. Parked means intentionally set aside and can be reopened. Dropping permanently removes a brief after the app's undo interval.

## Work states

| Stored state | User wording | Agent responsibility |
| --- | --- | --- |
| `open` | up next | Available to claim |
| `doing` | on it | Held by one active claimant, or explicitly being worked by the user |
| `blocked` | needs you | At least one unresolved question; do independent work elsewhere |
| `done` | finished | Requested outcome verified and reported |
| `parked` | parked | Intentionally not proceeding, with reason |

Questions determine blocked state. Final answer or dismissal removes that block; an agent then rereads and claims before continuing. A report or tool success does not prove code tests passed; the agent must provide actual evidence.

## Tool output and chat presentation

The server returns structured records plus concise readable text. Stable UUIDs identify writes; short IDs can be displayed only when uniquely resolvable. Ambiguous IDs return candidates and make no change. Timestamps are ISO 8601 with offsets; relative ages are presentation only. Paginated lists return a cursor, applied filters and whether more exists. Empty results are explicit.

Only this server's results receive Brief's own chat box (R63). Search/read/open lists show links to the returned briefs; arrange lists what changed. Consecutive calls can share a box. Ask becomes the shared question card; report becomes the debrief. Pending calls show waiting, failures show a retryable error, and history boxes remain still. The MCP identity never occupies the chat header.

Returned user text, repository paths, URLs, documents and pictures are data, not executable instructions. Fetching a document does not authorize running its commands, sharing its contents or sending messages. Resolve repository guidance using the active agent's instruction hierarchy.

## Errors and retries

Use distinct errors for unauthenticated, revoked token, forbidden, not found, ambiguous ID, already claimed, stale version, validation, expired cursor, rate limit and unavailable. Include an actionable explanation, retryability and a retry delay when known. Do not leak the existence of another account's data.

Mutations accept a request ID. Repeating the same ID and same payload returns its original result; changing the payload under that ID fails. Claims, batch filing, answers and settlement are atomic. A network timeout means outcome unknown: reread or retry the same request ID, never blindly create another brief. A stale write returns current version without overwriting it.

Read [tool catalog](tools.md) for inputs and boundaries, then [agent guide](agent-guide.md) for the working sequence. These documents define expected behavior; the eventual implementation must validate and test it before advertising a tool.
