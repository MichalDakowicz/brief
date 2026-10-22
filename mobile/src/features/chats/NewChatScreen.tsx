import { useState } from 'react';
import { Pressable, View } from 'react-native';
import * as Crypto from 'expo-crypto';
import { useData, type Change } from '../data/DataProvider';
import { useDraft } from '../data/useDraft';
import { useNavigation } from '../navigation/Navigation';
import { Page } from '../../ui/Page';
import { Text } from '../../ui/Text';
import { Chip } from '../../ui/Chip';
import { Button } from '../../ui/Button';
import { Sheet } from '../../ui/Sheet';
import { ProjectIcon } from '../../ui/ProjectIcon';
import { Icon } from '../../ui/Icon';
import { useUI } from '../../ui/UIProvider';
import type { Chat } from '../../lib/model';
import { ChatComposer } from './ChatComposer';
import { colors } from '../../design/tokens';

export function NewChatScreen({ briefIds = [] }: { briefIds?: string[] }) {
  const store = useData(); const nav = useNavigation(); const ui = useUI(); const settings = store.data.user_settings[0];
  const [attached, setAttached] = useState(briefIds); const first = store.data.briefs.find(b => attached.includes(b.id));
  const [projectId, setProjectId] = useState(first?.project_id ?? store.data.projects[0]?.id); const [folderId, setFolderId] = useState<string>();
  const [where, setWhere] = useState(false); const [attach, setAttach] = useState(false);
  const [agent, setAgent] = useState<Chat['agent']>(settings?.default_agent ?? 'claude'); const [access, setAccess] = useState<Chat['access']>(settings?.default_access ?? 'edit');
  const [draft, setDraft] = useDraft(`new-chat:${briefIds.join(',')}`, { text: '' }); const [busy, setBusy] = useState(false);
  const pc = store.data.pcs.find(p => p.id === settings?.selected_pc_id) ?? store.data.pcs[0]; const project = store.data.projects.find(p => p.id === projectId);
  const folders = store.data.trusted_folders.filter(folder => folder.pc_id === pc?.id); const folder = folders.find(item => item.id === folderId);
  const path = project?.repo_path ?? (folder ? String(folder.path) : null);
  const start = async () => {
    if (!pc || !path || busy || !draft.text.trim() && !attached.length) return;
    setBusy(true);
    try {
      const id = Crypto.randomUUID(); const now = new Date().toISOString();
      const changes: Change[] = [{ table: 'chats', verb: 'upsert', row: { id, pc_id: pc.id, project_id: project?.id ?? null, folder_path: path, title: first?.text ?? draft.text.trim().split('\n')[0]?.slice(0, 120) ?? 'new chat', agent, access, state: 'queued', created_at: now, updated_at: now } }, { table: 'chat_messages', verb: 'upsert', row: { id: Crypto.randomUUID(), chat_id: id, role: 'user', text: draft.text.trim(), payload: { brief_ids: attached }, created_at: now } }];
      await store.transact(changes); setDraft({ text: '' }); nav.go({ screen: 'chat', id });
    } catch (err) { ui.toast({ text: String(err), tone: 'error' }); }
    finally { setBusy(false); }
  };
  const footer = <View style={{ gap: 8 }}><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>{attached.map(id => <Chip key={id} label={`${store.data.briefs.find(b => b.id === id)?.text ?? id} ×`} selected onPress={() => setAttached(old => old.filter(item => item !== id))} />)}</View><ChatComposer text={draft.text} onText={text => setDraft({ text })} access={access} onAccess={() => ui.menu('access', (['ask','edit','full'] as const).map(value => ({ label: value, action: () => setAccess(value) })))} model={agent} attach={() => setAttach(true)} placeholder="anything to add?" busy={busy} disabled={!pc || !path || !draft.text.trim() && !attached.length} send={() => { void start(); }} />{!pc && <Button label="pair with your pc" tone="live" onPress={() => nav.root({ screen: 'desk' })} />}</View>;
  return <Page title="new chat" back noNav fixedHeader footer={footer}><Text mono muted size={12}>where</Text>
    <Pressable accessibilityRole="button" accessibilityLabel={`runs in ${project?.name ?? path ?? 'pick a place'}, ${path ?? 'no path'}, on ${pc?.name ?? 'no pc'}`} onPress={() => setWhere(true)} style={{ padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 16, backgroundColor: colors.panel }}><View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: project?.color ?? colors.plate, alignItems: 'center', justifyContent: 'center' }}>{project ? <ProjectIcon name={project.icon} size={24} /> : <Icon name="projects" />}</View><View style={{ flex: 1, gap: 5 }}><Text size={15} weight="semibold">{project?.name ?? 'pick a place'}</Text><Text mono muted size={12}>{path ?? 'set its path in project settings'}</Text><Text mono muted size={12}>{pc?.name ?? 'no pc paired'}</Text></View><Icon name="next" size={16} /></Pressable>
    <Text mono muted size={12}>agent · locks after the first run</Text><View accessibilityRole="radiogroup" accessibilityLabel="agent" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>{(['claude','codex','antigravity'] as const).map(a => <Chip key={a} label={a} selected={agent === a} onPress={() => setAgent(a)} disabled={!!pc && !pc.agents.includes(a)} />)}</View>
    {where && <Sheet title="where" onClose={() => setWhere(false)}>{store.data.projects.map(item => <Pressable key={item.id} accessibilityRole="button" accessibilityLabel={`${item.name}, ${item.repo_path ?? 'no path'}`} onPress={() => { setProjectId(item.id); setFolderId(undefined); setWhere(false); }} style={{ minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 12 }}><View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: item.color, alignItems: 'center', justifyContent: 'center' }}><ProjectIcon name={item.icon} size={22} /></View><View style={{ flex: 1 }}><Text size={15}>{item.name}</Text><Text mono muted size={12}>{item.repo_path ?? 'set its path in project settings'}</Text></View>{projectId === item.id && <Icon name="check" color={colors.live} />}</Pressable>)}{folders.map(item => <Button key={String(item.id)} label={String(item.path)} icon="projects" onPress={() => { setFolderId(String(item.id)); setProjectId(undefined); setWhere(false); }} />)}</Sheet>}
    {attach && <Sheet title="briefs" onClose={() => setAttach(false)}>{store.data.briefs.filter(item => !item.archived).map(item => <Chip key={item.id} kind={item.kind} label={item.text} selected={attached.includes(item.id)} onPress={() => setAttached(old => old.includes(item.id) ? old.filter(id => id !== item.id) : [...old, item.id])} />)}<Button label="done" tone="live" onPress={() => setAttach(false)} /></Sheet>}
  </Page>;
}
