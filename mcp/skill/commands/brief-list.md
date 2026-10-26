---
description: List Brief work for this checkout, a named project, all projects or unfiled inbox
argument-hint: "[project|all|inbox]"
---
Use Brief MCP. Call brief_orient with the actual working directory. If $ARGUMENTS
names a project, pass that project to brief_list_entries; all and inbox are valid
filters. With no argument, use the project resolved by orient. If no project is
linked, show that fact and list projects; do not assume unrelated work belongs here.
List open, doing and blocked briefs, excluding archived. Follow pagination.
Show the returned IDs, project, state and thought concisely. This lookup is read-only:
do not claim, edit or start work unless the user separately asks.
