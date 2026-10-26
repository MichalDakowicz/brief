# Brief

Standalone, private workspace for catching thoughts, filing briefs and working with agents. Dedicated Supabase database and accounts; no Ping dependency. The old `cellar/` checkout is an ignored, read-only reference.

The mobile rewrite is **in progress**. Database/auth foundation and an Android preview exist; not every approved board is complete. [Implementation ledger](docs/implementation.md) records verified behavior and remaining acceptance criteria.

Run `npm ci`, configure the two public mobile env values, then `npm run mobile`. See [development and verification](docs/development.md), [all auth redirects](docs/auth.md), [database](docs/database.md), and [Brief MCP setup](docs/mcp/setup.md). MCP mirrors Cellar's workflow against Brief's own data; mint connection tokens under settings → agents in either app.

Approved designs live under `design/mobile/`, `design/web/` and `design/desktop/`. Base-folder design files are concepts and notes; the subfolder boards win.
