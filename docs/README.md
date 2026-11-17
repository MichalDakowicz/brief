# Brief implementation docs

Approved boards in `design/mobile/`, `design/web/` and `design/desktop/` define the product. Root design boards explain intent; subfolder boards win on conflicts. `cellar/` is a read-only behavioral reference, never a dependency or migration source.

- [Authentication and complete redirect registry](auth.md)
- [Database ownership, migrations and reset](database.md)
- [Running, native builds and verification](development.md)
- [Agent-facing MCP contract](mcp/README.md)
- [Tool catalog and response rules](mcp/tools.md)
- [Agent workflow and examples](mcp/agent-guide.md)
- [Implementation and verification ledger](implementation.md)
- [Prioritized implementation tasklist and backlog review](implementation-tasklist.md)

The MCP documents are a specification, not a deployed implementation. The user requested a wording rewrite only. Do not point an agent at Cellar's endpoint or claim Brief's new MCP server already exists.
