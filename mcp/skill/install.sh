#!/bin/sh
# Open Brief's terminal agent/scope picker; BRIEF_TOKEN enables MCP setup.
set -eu
command -v node >/dev/null 2>&1 || { echo 'Node.js 18 or newer is required. Install Node.js, then run this command again.' >&2; exit 1; }
brief_work="$(mktemp -d)"
trap 'rm -f "$brief_work/install.mjs"; rmdir "$brief_work"' EXIT
curl -fsSL https://debriefit.web.app/skill/install.mjs -o "$brief_work/install.mjs"
node "$brief_work/install.mjs"
