export const briefMcpEndpoint = 'https://brcwbinkffupgsebwbpl.supabase.co/functions/v1/mcp';
export type AgentToken = { id: string; label: string; created_at: string; last_used_at: string | null; revoked_at: string | null };
export type MintedAgentToken = AgentToken & { token: string };
export function agentConfig(token: string, agent = 'agent') {
  return JSON.stringify({ mcpServers: { brief: { type: 'http', url: briefMcpEndpoint,
    headers: { Authorization: `Bearer ${token}`, 'x-brief-agent': agent } } } }, null, 2);
}
export const briefSkillHome = 'https://debriefit.web.app/skill';
export type InstallShell = 'powershell' | 'sh';
/** Only fixed URLs and validated minted tokens enter executable shell text. */
export function agentInstallCommand(shell: InstallShell, token?: string | null) {
  const clean = token?.trim();
  if (clean && !/^brf_[a-f0-9]{64}$/.test(clean)) throw new Error('invalid Brief agent token');
  if (shell === 'powershell') {
    const install = `irm ${briefSkillHome}/install.ps1 | iex`;
    return clean
      ? `$env:BRIEF_TOKEN='${clean}'; try { ${install} } finally { Remove-Item Env:BRIEF_TOKEN -ErrorAction SilentlyContinue }`
      : install;
  }
  return `curl -fsSL ${briefSkillHome}/install.sh | ${clean ? `BRIEF_TOKEN='${clean}' ` : ''}sh`;
}
