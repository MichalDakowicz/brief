import { View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { agentInstallCommand, type InstallShell } from '../../../../packages/core/src/agentAccess';
import { Text } from '../../ui/Text';
import { Button } from '../../ui/Button';
import { useUI } from '../../ui/UIProvider';

export function SkillInstall({ token }: { token?: string | null }) {
  const ui = useUI();
  const copy = async (shell: InstallShell) => {
    try {
      await Clipboard.setStringAsync(agentInstallCommand(shell, token));
      ui.toast({ text: token ? 'setup command copied' : 'skill install command copied', tone: 'done' });
    } catch (error) { ui.toast({ text: error instanceof Error ? error.message : 'could not copy install command', tone: 'error' }); }
  };
  return <View style={{ gap: 12 }}>
    <Text mono muted size={12}>install for your agents</Text>
    <Text muted>{token
      ? 'Open the terminal installer and pick Claude Code, Codex, Antigravity, Cursor, Gemini CLI, GitHub Copilot CLI, or all. Choose global or current-project setup and review the destination paths.'
      : 'Open the agent picker and install the Brief skill globally or in the current project. Mint a token first to connect MCP too.'}</Text>
    <Text muted size={12}>Requires Node.js 18+. Existing settings stay intact; setup backs up the MCP config.{token ? ' This command contains your token; keep it private, including terminal history.' : ''}</Text>
    <Button label={`copy ${token ? 'setup' : 'install'} · windows`} onPress={() => { void copy('powershell'); }} />
    <Button label={`copy ${token ? 'setup' : 'install'} · mac + linux`} onPress={() => { void copy('sh'); }} />
    <Text muted size={12}>For a local install, run the command from your project folder. Arrows move, Space toggles, A selects all, and Enter reviews and confirms.</Text>
  </View>;
}
