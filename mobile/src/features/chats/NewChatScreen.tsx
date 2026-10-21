import { useState } from 'react';
import { View } from 'react-native';
import * as Crypto from 'expo-crypto';
import { useData, type Change } from '../data/DataProvider';
import { useDraft } from '../data/useDraft';
import { useNavigation } from '../navigation/Navigation';
import { Page } from '../../ui/Page';
import { Text } from '../../ui/Text';
import { Chip } from '../../ui/Chip';
import { Field } from '../../ui/Field';
import { Button } from '../../ui/Button';
import { useUI } from '../../ui/UIProvider';
import type { Chat } from '../../lib/model';
import { VoiceButton } from './VoiceButton';
import { colors } from '../../design/tokens';

export function NewChatScreen({ briefIds = [] }: { briefIds?: string[] }) {
  const store = useData(); const nav = useNavigation(); const ui = useUI(); const settings = store.data.user_settings[0];
  const first = store.data.briefs.find(b => briefIds.includes(b.id));
  const [projectId, setProjectId] = useState(first?.project_id ?? store.data.projects[0]?.id);
  const [agent, setAgent] = useState<Chat['agent']>(settings?.default_agent ?? 'claude'); const [access, setAccess] = useState<Chat['access']>(settings?.default_access ?? 'edit');
  const [draft, setDraft] = useDraft(`new-chat:${briefIds.join(',')}`, { text: '' }); const [busy, setBusy] = useState(false);
  const pc = store.data.pcs.find(p => p.id === settings?.selected_pc_id) ?? store.data.pcs[0]; const project = store.data.projects.find(p => p.id === projectId);
  const start = async () => {
    if (!pc || !project?.repo_path) return;
    setBusy(true);
    try {
      const id = Crypto.randomUUID(); const now = new Date().toISOString();
      const changes: Change[] = [{ table: 'chats', verb: 'upsert', row: { id, pc_id: pc.id, project_id: project.id, folder_path: project.repo_path, title: first?.text ?? draft.text.trim().split('\n')[0]?.slice(0, 120) ?? 'new chat', agent, access, state: 'queued', created_at: now, updated_at: now } }, { table: 'chat_messages', verb: 'upsert', row: { id: Crypto.randomUUID(), chat_id: id, role: 'user', text: draft.text.trim(), payload: { brief_ids: briefIds }, created_at: now } }];
      await store.transact(changes); setDraft({ text: '' }); nav.go({ screen: 'chat', id });
    } catch (err) { ui.toast({ text: String(err), tone: 'error' }); }
    finally { setBusy(false); }
  };
  return <Page title="new chat" back noNav><Text mono muted size={12}>where</Text><View style={{ padding: 16, gap: 8, borderRadius: 16, backgroundColor: colors.panel }}><Text weight="semibold">{project?.name ?? 'pick a project'}</Text><Text mono muted size={12}>{project?.repo_path ?? 'set its path in project settings'}</Text><Text mono muted size={12}>{pc?.name ?? 'no pc paired'}</Text></View><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>{store.data.projects.map(p => <Chip key={p.id} label={p.name} selected={p.id === projectId} onPress={() => setProjectId(p.id)} />)}</View><Text mono muted size={12}>agent · locks after the first run</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>{(['claude','codex','antigravity'] as const).map(a => <Chip key={a} label={a} selected={agent === a} onPress={() => setAgent(a)} disabled={!!pc && !pc.agents.includes(a)} />)}</View><Text mono muted size={12}>access</Text><View style={{ flexDirection: 'row', gap: 7 }}>{(['ask','edit','full'] as const).map(a => <Chip key={a} label={a} selected={access === a} onPress={() => setAccess(a)} />)}</View>{briefIds.map(id => <Chip key={id} label={store.data.briefs.find(b => b.id === id)?.text ?? id} selected onPress={() => nav.go({ screen: 'brief', id })} />)}<Field accessibilityLabel="message to agent" placeholder="reply to the agent" multiline value={draft.text} onChangeText={text => setDraft({ text })} style={{ minHeight: 140, borderRadius: 24 }} /><VoiceButton text={draft.text} onText={text => setDraft({ text })} />{!pc ? <Button label="pair with your pc" tone="live" onPress={() => nav.root({ screen: 'desk' })} /> : <Button label="send" icon="send" tone="live" busy={busy} disabled={!project?.repo_path || (!draft.text.trim() && !briefIds.length)} onPress={() => { void start(); }} />}</Page>;
}
