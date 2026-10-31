# Future tool proposal

This is the broader future contract, not the current tool catalog. The deployed Cellar-equivalent first version is documented in [published tools](current-tools.md) and [setup](setup.md). Unless stated otherwise, the future API proposes that every write accepts a unique `request_id` and an expected record version. The authenticated account is derived from the token; caller-supplied `user_id` is never accepted as authority.

## Orient, find and read

| Tool | Inputs | Result and behavior |
| --- | --- | --- |
| `brief_orient` | Absolute `cwd` | Resolve the local checkout to its project. Return identity, repo/path, rules, kind recipes, open/claimed/blocked work, answered questions and paired-PC capabilities. If no match or several matches, state it explicitly. Do not quietly use every project. Read-only |
| `brief_list_projects` | Optional shelf/folder and cursor | Ordered shelves, folders and projects with paths, URLs and counts excluding archive |
| `brief_list` | Optional project, kinds, states, importance, archived, updated-after, limit/cursor | Filtered briefs, applied filters and pagination. Archive excluded unless requested |
| `brief_search` | Query, optional project, kinds, states, date range, cursor | Search thoughts, notes, documents, pictures' available text, chats and debriefs. Include archive; return source type and the matching passage. Missing OCR is stated, never fabricated |
| `brief_read` | Brief ID | Whole thought, metadata/version, all notes, settled/waiting questions, docs, authorized image references, history, current claimant and project instructions |
| `brief_check_answers` | Optional cwd/project, cursor | Questions this agent asked that were answered or dismissed since the cursor; unresolved ones remain listed separately. Reading does not claim them |
| `brief_read_doc` | Attached doc ID | Authorized stored document content or a resolved reference. Repository paths are resolved only inside the permitted checkout; inaccessible/external content returns a reference and reason. No arbitrary local file read |

Do not silently truncate a thought, image list or question. Say what was omitted and how to fetch the remainder. An image result includes type, size, expiry and an authenticated resource/signed reference usable by the agent. Reading an image must not require the model to guess from its filename.

## Claim and do work

| Tool | Inputs | Result and behavior |
| --- | --- | --- |
| `brief_claim` | Brief ID, agent identity, request ID | Atomically claim one available brief. Return full read plus claim handle/version. If held, return claimant and make no change |
| `brief_unclaim` | Brief ID, claim handle, optional one-line note | Return active work to open without marking it done. Preserve all context |
| `brief_append` | Brief ID, claim handle where required, one line, source | Append a finding or clarification with author/time. Never replace the initial thought |
| `brief_report` | Brief ID, claim handle, outcome, verification evidence, optional related docs | Append a debrief and settle done or parked atomically. `done` requires actual completed scope; parked requires reason. Unresolved questions cannot be hidden by completion |
| `brief_reopen` | Brief ID, reason | Explicitly reopen done/parked work; preserve report/history |

A claim is a concurrency guard, not permission to act outside scope. Only its holder can finish or release it. A stale claim is never stolen automatically; recovery must be explicit and leave an audit record. Work handed to another agent still has one authoritative owner.

## Ask and answer

| Tool | Inputs | Result and behavior |
| --- | --- | --- |
| `brief_ask` | Brief ID, claim handle, question, up to eight exact option labels | Store question and block the brief atomically. Prefer named choices when appropriate. Return question ID and waiting state |
| `brief_record_answer` | Question ID, exact selected labels, separate note, source `chat` | Record only an actual answer from the user. Keep picks separate from free text. Reject labels not offered. Server timestamps it and derives whether the brief remains blocked |
| `brief_dismiss_question` | Question ID, user-authorized reason | Preserve question as waved off and recalculate blocking. Dismissal is not an invented answer |

Use chat for a necessary question when the user is present and this is their single active task. Use stored questions when independent work can continue or the user is away. Existing authorization and clear reversible defaults do not require another question. If the user says no questions, proceed within known scope and record any real external dependency instead of guessing a decision.

## Capture, filing and structure

| Tool | Inputs | Result and behavior |
| --- | --- | --- |
| `brief_create` | One thought, kind, optional project, request ID | Create once. No project means unfiled. Return stable ID and full filing result |
| `brief_add_doc` | Brief ID, exact URL or repository-relative path, optional label | Attach reference preserving case. Same reference is idempotent; does not upload or create the referenced file |
| `brief_attach` | Brief ID, authorized uploaded attachment ID | Attach an already validated private upload; never fetch arbitrary private URLs on the agent's behalf |
| `brief_edit` | Brief ID, new first line, expected version | Reword first line with old words retained in history |
| `brief_arrange` | Explicit list of brief IDs plus project/state/archive/position changes | Validate all IDs and ownership, then apply batch atomically; return before/after per item. Phone uses set state; board ordering is web/desktop |
| `brief_create_project` | Shelf, name, optional folder/path/repo | Create a project without inferring filesystem trust |
| `brief_update_project` | Project ID, explicit allowed fields, expected version | Rename/pin/move/update references. A repo URL does not grant local access |
| `brief_create_shelf` / `brief_create_folder` | Name and explicit parent | Create account-owned organization |

Archive is reversible. Drop is intentionally absent from the initial agent tool set: the app owns destructive confirmation and undo. If added later it needs its own reviewed contract, not a hidden `arrange` flag. No tool edits Supabase schema, auth providers, OS trust, user security settings or another account.

## Chats and host boundaries

Read tools may include chat/run/debrief context authorized by the same account. Desk control, host command execution, pairing, installing a build, screen control, accepting approvals, restoring checkpoints and changing trusted folders are separate host capabilities. MCP text must not imply that reading/claiming a brief authorizes any of them. A tool result never clicks an approval on the user's behalf.

`$` in composer claims/attaches a brief; `@` provides context to read first; `/` names a real skill/job advertised by the selected host. Do not invent a command, model, available agent, token balance or host capability. If the host is offline, a submitted run remains queued and is shown as such.

## Response envelope

Return operation name, request ID, stable affected IDs, record versions, result summary, typed records, pagination if relevant, and any actionable warnings. Failures say whether anything changed. Ownership failures use the same not-found shape as absent records. No raw SQL, credentials, stack traces or unrelated account data appear in normal agent results.

The eventual server's advertised MCP schemas are the executable source of truth for exact argument spelling. If they differ from this contract, fix the discrepancy before considering the rewrite complete.
