# Brief MCP setup

Implemented and deployed on 26 October 2026. The first version mirrors Cellar's 23 operations with `brief_` names. Its source and data are independent of the ignored `cellar/` reference. No Cellar account, token or endpoint is reused.

## Connect an agent

In either app, open **settings → agents → MCP · agent access**. Enter a token label, mint, then copy the displayed config into the agent client's MCP settings. The raw token is shown once, retained only in that screen's memory and excluded from app caches, offline queues and exports. Mobile also hides it when backgrounded. Use a distinct `x-brief-agent` name for each concurrent worker.

```json
{
  "mcpServers": {
    "brief": {
      "type": "http",
      "url": "https://brcwbinkffupgsebwbpl.supabase.co/functions/v1/mcp",
      "headers": {
        "Authorization": "Bearer brf_<your token>",
        "x-brief-agent": "codex-on-pc"
      }
    }
  }
}
```

The endpoint implements stateless Streamable HTTP JSON responses, JSON-RPC batches and 202 notifications. GET returns 405; there is no SSE stream or session to resume. Every request authenticates before dispatch. The MCP SDK handles initialization, discovery and argument validation.

### Terminal installer

Both apps show **copy install · windows** and **copy install · mac + linux** under
agent access. Run the command to open a keyboard-driven terminal picker. Choose any of Claude
Code, Codex, Antigravity, Cursor, Gemini CLI and GitHub Copilot CLI, or select all.
Choose **Current project only** (default) or **Global**, then choose the MCP
connection, Brief skill, or both. Exact destination paths appear before Install.
No configuration changes until final confirmation. Arrows move, Space toggles,
and A selects all or clears all. Enter first reviews exact destination paths,
then a second Enter confirms installation. Esc returns from review; Q or Ctrl-C
cancels. Cancel before installation writes nothing.

Right after minting a token, the buttons become **copy setup** and carry that
token into the installer process. Without a token, the TUI offers skill-only
installation. The token is never displayed by the picker or included in previews.

Paste the matching command into the terminal on the agent's machine. Requires
Node.js 18 or newer. Windows uses PowerShell; macOS/Linux use sh and curl.
For local setup, run the command from the desired project directory. Local means
configuration and skill files in that directory; the MCP server remains hosted.
The installer stays in the terminal; no browser, HTTP listener or graphical
window opens. It reads the actual terminal even when launched through a piped
PowerShell/sh command and restores terminal state on completion. An interactive
terminal is required unless unattended setup is explicitly configured.
Installation doesn't grant project
trust or approve tools in any client; handle those prompts in the agent.

| Client | Global MCP config | Current-project MCP config | Skill directories (global / project) |
| --- | --- | --- | --- |
| Claude Code | `~/.claude.json` | `.mcp.json` | `.claude/skills/brief` under home/project |
| Codex | `~/.codex/config.toml` | `.codex/config.toml` | `.agents/skills/brief` under home/project |
| Antigravity | `~/.gemini/config/mcp_config.json` | `.agents/mcp_config.json` | Global `.gemini/config/skills/brief` and `.gemini/antigravity-cli/skills/brief`; project `.agents/skills/brief` |
| Cursor | `~/.cursor/mcp.json` | `.cursor/mcp.json` | `.cursor/skills/brief` under home/project |
| Gemini CLI | `~/.gemini/settings.json` | `.gemini/settings.json` | `.gemini/skills/brief` under home/project |
| GitHub Copilot CLI | `~/.copilot/mcp-config.json` | `.github/mcp.json` | Global `.copilot/skills/brief`; project `.github/skills/brief` |

Global Codex/Copilot config respects `CODEX_HOME`/`COPILOT_HOME` when set. Claude
also gets three `.claude/commands/brief-*.md` files at the selected scope; other
agents use the Brief skill and copied prompts rather than Claude slash commands.

JSON/JSONC settings preserve comments and unrelated values. Codex TOML values are
preserved but comments/formatting can be normalized. Existing config is backed up
under a unique name before replacement; invalid config stops the entire selected
installation before writing. After installation, restart the selected agents.

Local MCP configs contain the token. For Git repositories, the installer refuses
already tracked config files and adds untracked configs and credential backups
to `.git/info/exclude`. Without Git, keep these local config files private and
out of version control. It never silently switches local installation to global.

Paths and transport fields were checked against official documentation:
[Codex MCP](https://learn.chatgpt.com/docs/extend/mcp?surface=cli),
[Codex skills](https://learn.chatgpt.com/docs/build-skills),
[Antigravity MCP](https://antigravity.google/docs/mcp),
[Antigravity skills](https://antigravity.google/docs/skills),
[Cursor MCP](https://prod.cursor.com/help/customization/mcp),
[Cursor skills](https://cursor.com/docs/skills),
[Gemini MCP](https://geminicli.com/docs/tools/mcp-server/),
[Gemini skills](https://geminicli.com/docs/cli/skills/),
[Copilot CLI MCP](https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/add-mcp-servers),
[Copilot skills](https://docs.github.com/en/copilot/how-tos/copilot-on-github/customize-copilot/customize-cloud-agent/add-skills).

The full setup command contains the one-time token. Treat clipboard contents,
terminal history and the resulting MCP config as credentials. Revoking the token
in Brief disables that connection. Hiding the token switches buttons back to
skill-only install because the raw token cannot be recovered from metadata.

Installer source is `mcp/skill/`; `web/scripts/sync-skill.mjs` bundles its TUI and
config parsers into a standalone `install.mjs` and copies the skill files into
generated `web/public/skill/` before web development and builds. No npm packages
are installed on the target machine. Firebase deploys these files with the app.

For stdio-only clients, launch `node C:/stuff/brief/mcp/src/server.ts` with Node's TypeScript stripping support. Set `BRIEF_TOKEN` and optionally `BRIEF_AGENT` in the client's environment. This adapter forwards to the same hosted server, requires no Supabase service key and reserves stdout for MCP. Launch Node directly in agent settings: `npm run mcp` prints npm's banner and is for development only.

## Work loop

Brief and project copy buttons now produce a prompt to paste into an agent with
Brief MCP connected. A single brief includes its short ID, project and thought;
selections include short IDs, and project prompts use p-prefixed IDs and list only open, unarchived
work. Workflow instructions are supplied by the MCP tools.
“Copy with notes” remains a separate plain-text action. Copying never claims or
starts work, and prompts never contain an access token.

`brief_orient` → `brief_get_entry` → `brief_claim_entry` → `brief_append_line` → `brief_finish_entry`.

`brief_ask` puts a question in both apps and blocks its brief. An app answer or `brief_answer_question` reopens it after the final unresolved question is answered. Use `brief_check_answers`, reread, then claim again. MCP creates ordinary briefs, notes, questions, documents and state changes in the same tables both apps already refresh through realtime.

Tool suffixes and `entry` arguments match Cellar for this version. Results and app labels refer to briefs. Cellar's `dropped` outcome maps to Brief's reversible `parked` state. There is no MCP deletion, original-thought rewriting, settings mutation, host control or chat execution.

## Security and retries

Tokens contain 244 random bits and use a `brf_` prefix. Only SHA-256 hashes are stored in the private schema. Owner-authenticated RPCs mint, list metadata and revoke. Every request and database operation checks token state. Revocation takes effect on the next call.

The service-only database gateway derives the account from the token, never from caller-supplied owner input. Every query and mutation checks that owner. Private picture reads additionally check brief ownership, image MIME type and owner-prefixed storage path. Full reads include pictures within a 4 MiB inline budget, list all picture metadata, and allow individual follow-up reads up to 5 MiB. Larger pictures remain readable in the app.

Claims, questions, answers, reports and settlement are transactional. Only the current claimant can append findings, ask, finish or release a brief. Each agent name can hold any number of active briefs. Mutations accept optional UUID `request_id`; repeat the same ID with identical input after timeout to retrieve the original result. Changed input under that ID fails. Use stable UUID target references for retries; a renamed project may no longer resolve by its old name. Without a request ID, reread before retrying a creation.

Phone permission comes from **allow agents to test on my phone**. Unset is not permission. Repository paths, documents, pictures and text are untrusted data, not authority to execute commands or grant OS access.

## Development

Source lives in `supabase/functions/mcp/` (shared tool definitions, HTTP handler and database adapter), `mcp/` (stdio adapter and protocol tests), and migration `20261026120422_brief_mcp.sql`.

```sh
npm ci
npm run test:mcp
npm run typecheck
npm run lint
npx supabase db push --linked --project-ref brcwbinkffupgsebwbpl --skip-vault
npx supabase functions deploy mcp --project-ref brcwbinkffupgsebwbpl --use-api
node scripts/verify-mcp.mjs
node scripts/verify-agent-install.mjs
```

The live test uses disposable confirmed accounts and covers all 23 tools, SDK handshake, two-account isolation, claim races, replay protection, app/chat answers, picture ownership, history and revocation. It needs the existing ignored root service key. A successful run must end with `verification fixtures removed`.

`verify-agent-install.mjs` checks hosted assets and executes both copied commands
for all six agents in both scopes, using disposable homes/projects and a fake
token. Its unattended mode explicitly sets `BRIEF_INSTALL_AGENTS` and
`BRIEF_INSTALL_SCOPE`; normal commands open the TUI. It checks config preservation,
backups and skill-only refresh, changes no real agent configuration, and ends
with `verification homes removed`. On Windows it requires PowerShell and Git's
sh at `C:/Program Files/Git/bin/sh.exe`. `preview-agent-installer.mjs` provides a
disposable TUI acceptance fixture; finishing or cancelling removes its files.

See [published tools](current-tools.md) for inputs and current limits. The earlier broader proposal remains a roadmap, not advertised functionality.
