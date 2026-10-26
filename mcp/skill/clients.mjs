import path from 'node:path';
import { parse as parseToml, stringify as stringifyToml } from 'smol-toml';
import { parse as parseJsonc, modify, applyEdits } from 'jsonc-parser';

export const endpoint = 'https://brcwbinkffupgsebwbpl.supabase.co/functions/v1/mcp';
export const clients = [
  { id: 'claude', name: 'Claude Code', config: '.claude.json', local: '.mcp.json', skills: ['.claude/skills/brief'], localSkills: ['.claude/skills/brief'], commands: true },
  { id: 'codex', name: 'Codex', config: '.codex/config.toml', local: '.codex/config.toml', skills: ['.agents/skills/brief'], localSkills: ['.agents/skills/brief'], toml: true },
  { id: 'antigravity', name: 'Antigravity', config: '.gemini/config/mcp_config.json', local: '.agents/mcp_config.json', skills: ['.gemini/config/skills/brief', '.gemini/antigravity-cli/skills/brief'], localSkills: ['.agents/skills/brief'] },
  { id: 'cursor', name: 'Cursor', config: '.cursor/mcp.json', local: '.cursor/mcp.json', skills: ['.cursor/skills/brief'], localSkills: ['.cursor/skills/brief'] },
  { id: 'gemini', name: 'Gemini CLI', config: '.gemini/settings.json', local: '.gemini/settings.json', skills: ['.gemini/skills/brief'], localSkills: ['.gemini/skills/brief'] },
  { id: 'copilot', name: 'GitHub Copilot CLI', config: '.copilot/mcp-config.json', local: '.github/mcp.json', skills: ['.copilot/skills/brief'], localSkills: ['.github/skills/brief'] },
];
export function selectionOptions(input = {}) {
  if (!['global', 'local'].includes(input.scope)) throw new Error('Choose global or current-project installation.');
  if (!Array.isArray(input.agents) || !input.agents.length || input.agents.some(id => !clients.some(client => client.id === id))) throw new Error('Choose at least one supported agent.');
  const result = { agents: [...new Set(input.agents)], scope: input.scope, mcp: input.mcp === true, skill: input.skill === true };
  if (!result.mcp && !result.skill) throw new Error('Choose MCP connection, skill, or both.');
  return result;
}
export function clientPaths(client, { home, cwd, scope, env = {} }) {
  const root = scope === 'local' ? cwd : home;
  let config = path.join(root, scope === 'local' ? client.local : client.config);
  if (scope === 'global' && client.id === 'codex' && env.CODEX_HOME) config = path.join(path.resolve(env.CODEX_HOME), 'config.toml');
  if (scope === 'global' && client.id === 'copilot' && env.COPILOT_HOME) config = path.join(path.resolve(env.COPILOT_HOME), 'mcp-config.json');
  return { config, skills: (scope === 'local' ? client.localSkills : client.skills).map(relative => path.join(root, relative)),
    commands: client.commands ? path.join(root, '.claude', 'commands') : null };
}
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
export function mcpEntry(client, token, hostname) {
  const headers = { Authorization: `Bearer ${token}`, 'x-brief-agent': `${client.id}-${hostname}`.slice(0, 40) };
  switch (client.id) {
    case 'codex': return { url: endpoint, http_headers: headers };
    case 'antigravity': return { serverUrl: endpoint, headers };
    case 'gemini': return { httpUrl: endpoint, headers };
    case 'cursor': return { url: endpoint, headers };
    case 'copilot': return { type: 'http', url: endpoint, headers, tools: ['*'] };
    default: return { type: 'http', url: endpoint, headers };
  }
}
export function mergeConfig(client, original, token, hostname) {
  const entry = mcpEntry(client, token, hostname);
  if (client.toml) {
    let config;
    try { config = parseToml(original || ''); } catch { throw new Error('Codex config is not valid TOML; left it unchanged.'); }
    if (config.mcp_servers !== undefined && !object(config.mcp_servers)) throw new Error('Codex mcp_servers must be a table; left it unchanged.');
    config.mcp_servers ??= {};
    config.mcp_servers.brief = entry;
    // TOML values are preserved; formatting/comments are normalized. Exact original is backed up.
    return stringifyToml(config);
  }
  const errors = [], text = original?.trim() ? original : '{}';
  const config = parseJsonc(text, errors, { allowTrailingComma: true });
  if (errors.length || !object(config) || (config.mcpServers !== undefined && !object(config.mcpServers))) {
    throw new Error(`${client.name} config is not a valid JSON object with an mcpServers object; left it unchanged.`);
  }
  return applyEdits(text, modify(text, ['mcpServers', 'brief'], entry, { formattingOptions: { insertSpaces: true, tabSize: 2, eol: text.includes('\r\n') ? '\r\n' : '\n' } })) + (text.endsWith('\n') ? '' : '\n');
}
