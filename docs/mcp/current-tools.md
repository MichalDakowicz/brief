# Published tools

First version exposes Cellar's 23 operations with `brief_` names. Exact schemas live in `supabase/functions/mcp/server.ts` and MCP `tools/list`. All writes accept optional UUID `request_id` for replay protection. Targets accept full UUIDs, unique UUID prefixes of at least four characters, p-prefixed project UUID prefixes, or exact project/shelf names. Ambiguous references fail without mutation.

| Tool | Inputs | Result |
| --- | --- | --- |
| `brief_orient` | `cwd` | Closest linked projects, open/doing/blocked briefs and phone permission; no unrelated fallback |
| `brief_list_shelves` | none | Shelves with projects |
| `brief_list_projects` | optional `shelf` | Projects with paths, remote URLs and open counts |
| `brief_list_entries` | optional `project`, `kinds`, `states`, `search`, `archived`, `limit`, `cursor`, `json` | Brief rows, applied filters, `more`, next numeric offset cursor. Default 40/max 200. Search includes thought and notes; archive excluded by default. `inbox`/`unfiled` means no project; `all` means all projects. `json` is accepted for parity; results are JSON text in either case |
| `brief_get_entry` | `entry` | Brief, project, notes, questions, docs, picture metadata, kind recipe, account rules and inline pictures |
| `brief_get_picture` | `entry`, picture UUID `picture` | Authorized image as MCP image content |
| `brief_check_answers` | optional `cwd` | Agent's answered/dismissed questions, scoped to checkout if supplied. Previously returned answers can reappear |
| `brief_claim_entry` | `entry` | Atomic claim and full read with pictures |
| `brief_append_line` | `entry`, `text` | Append finding to own claim |
| `brief_ask` | `entry`, `question`, optional `options` (up to 8) | Store question and block own claim |
| `brief_answer_question` | `entry`, optional question UUID `question`, `picks`, `note`, legacy `answer` | Actual user answer from chat; require single unresolved question or explicit target. Reject unoffered labels. Final answer reopens |
| `brief_finish_entry` | `entry`, `outcome`, `note` | Append report and settle own claim. `done` finishes; `dropped`/`parked` parks |
| `brief_unclaim_entry` | `entry`, optional `note` | Release own claim to open |
| `brief_reopen_entry` | `entry`, `reason` | Record reason and reopen done/parked/archived work |
| `brief_archive_entry` | `entry`, `reason` | Record reason and hide brief. Protect another agent's active claim |
| `brief_create_entry` | `text`, `kind`, optional `project` | Create separate finding; omitted project means unfiled |
| `brief_add_doc` | `entry`, `ref`, optional `label` | Attach exact reference preserving case; duplicate returns existing document |
| `brief_create_shelf` | `name` | Create at end |
| `brief_rename_shelf` | `shelf`, `name` | Rename |
| `brief_create_project` | `shelf`, `name`, optional `repo_path`, `repo_url` | Create at end of shelf |
| `brief_rename_project` | `project`, `name` | Rename without moving contents |
| `brief_move_project` | `project`, `shelf` | Move to end, preserve briefs, clear old folder grouping |
| `brief_link_repo` | `project`, optional `repo_path`, `repo_url` (at least one) | Update supplied repo references |

Kinds: `idea`, `removal`, `glitch`, `question`, `research`, `copy`, `design`. Stored states: `open`, `doing`, `blocked`, `done`, `parked`; `dropped` is accepted as a parked filter/outcome.

Tools return readable JSON text; image reads add MCP image blocks. Argument/business-rule failures use `isError: true`; missing/revoked credentials return HTTP 401. Unavailable backend/auth returns 503. Malformed JSON returns a JSON-RPC parse error. Unknown methods use SDK JSON-RPC errors.

Offset cursors operate on fresh data, so lists can shift between calls. The gateway currently loads the account's brief workspace per read, matching Cellar's approach; large accounts need later bounded queries. This version does not advertise stable snapshot cursors, typed version-conflict envelopes, general batch arrangement, folders, chats, host control, OCR or document-content reads.
