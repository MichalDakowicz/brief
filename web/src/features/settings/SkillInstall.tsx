import { agentInstallCommand, type InstallShell } from '@brief/core';
import { useUI } from '../../ui/UI';

export function SkillInstall({ token }: { token?: string | null }) {
  const ui = useUI();
  const copy = async (shell: InstallShell) => {
    try {
      await navigator.clipboard.writeText(agentInstallCommand(shell, token));
      ui.toast(token ? 'setup command copied' : 'skill install command copied');
    } catch (error) { ui.report(error); }
  };
  return <section className="agent-install">
    <h3 className="section-label">install for your agents</h3>
    <p className="secondary">{token
      ? 'Run this command to open the terminal installer. Pick Claude Code, Codex, Antigravity, Cursor, Gemini CLI, GitHub Copilot CLI, or all. Choose global or current-project setup and review the destination paths before installing.'
      : 'Run this command to open the agent picker and install the Brief skill. Choose global or current-project setup. Mint a token first to connect MCP too.'}</p>
    <p className="muted">Requires Node.js 18+. Existing settings stay intact; setup saves a backup before changing MCP config.{token ? ' This command contains your token; keep it private, including terminal history.' : ''}</p>
    <div className="chips">
      <button className="chip" onClick={() => void copy('powershell')}>copy {token ? 'setup' : 'install'} · windows</button>
      <button className="chip" onClick={() => void copy('sh')}>copy {token ? 'setup' : 'install'} · mac + linux</button>
    </div>
    <p className="muted">For a local install, run the command from your project folder. Use arrows to move, Space to toggle, A to select all, and Enter to review and confirm.</p>
  </section>;
}
