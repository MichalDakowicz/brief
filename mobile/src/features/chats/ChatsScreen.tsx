import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useData } from '../data/DataProvider';
import { useNavigation } from '../navigation/Navigation';
import { Page } from '../../ui/Page';
import { Text } from '../../ui/Text';
import { Chip } from '../../ui/Chip';
import { Icon } from '../../ui/Icon';
import { IconButton } from '../../ui/IconButton';
import { Sheet } from '../../ui/Sheet';
import { Button } from '../../ui/Button';
import { Field } from '../../ui/Field';
import { colors } from '../../design/tokens';
import { age, type Chat } from '../../lib/model';
import { useUI } from '../../ui/UIProvider';

export function ChatsScreen() {
  const store = useData(); const nav = useNavigation(); const ui = useUI(); const [query, setQuery] = useState(''); const [scope, setScope] = useState<string>(); const [scopeOpen, setScopeOpen] = useState(false); const [searchOpen, setSearchOpen] = useState(false); const [renaming, setRenaming] = useState<Chat>(); const [name, setName] = useState('');
  const chats = store.data.chats.filter(c => (!scope || c.project_id === scope) && c.title.toLowerCase().includes(query.toLowerCase())).sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  const stopChats = async (items: Chat[]) => { if (!items.length || !await ui.confirm({ title: items.length > 1 ? 'stop all agents?' : 'stop the agent?', body: items.length > 1 ? `${items.length} runs stop after the step they are on.` : 'it stops after the step it is on.', keep: 'keep running', action: items.length > 1 ? 'stop all' : 'stop' })) return; await store.transact(items.map(item => ({ table: 'chats', verb: 'update', row: { id: item.id, stop_requested_at: new Date().toISOString() } }))); };
  const menu = (chat: Chat) => ui.menu(chat.title, [
    { label: 'rename', icon: 'edit', action: () => { setName(chat.title); setRenaming(chat); } },
    { label: 'stop', icon: 'removal', destructive: true, disabled: !['running','queued','needs_you'].includes(chat.state), detail: !['running','queued','needs_you'].includes(chat.state) ? 'not running' : undefined, action: () => { void stopChats([chat]); } },
    { label: 'drop chat', icon: 'drop', destructive: true, action: () => { void ui.confirm({ title: 'drop this chat?', body: chat.title }).then(ok => { if (ok) void store.defer([{ table: 'chats', verb: 'delete', row: { id: chat.id } }], 'chat dropped'); }); } },
  ]);

  return <Page title="chats" count={chats.length} action={<IconButton name="search" label="search chats" onPress={() => setSearchOpen(!searchOpen)} />}>{searchOpen && <Field accessibilityLabel="search chats" placeholder="search chats" value={query} onChangeText={setQuery} autoFocus />}<View style={{ flexDirection: 'row', gap: 7 }}><Chip label={store.data.projects.find(p => p.id === scope)?.name ?? 'all projects'} icon="down" onPress={() => setScopeOpen(true)} /></View>
    {(['needs you','on it','lately'] as const).map(section => {
      const items = chats.filter(c => section === 'needs you' ? c.state === 'needs_you' : section === 'on it' ? c.state === 'running' || c.state === 'queued' : ['done','stopped','failed'].includes(c.state)).sort((a,b) => section === 'lately' ? Number(!!b.debrief && !b.debrief_read_at) - Number(!!a.debrief && !a.debrief_read_at) || b.updated_at.localeCompare(a.updated_at) : 0);
      return !items.length ? null : <View key={section} style={{ gap: 4 }}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Text accessibilityRole="header" size={15} weight="semibold" color={section === 'needs you' ? colors.amber : colors.text} style={{ paddingVertical: 12 }}>{section}</Text><Text mono muted size={12}>{items.length}</Text>{section === 'on it' && <Text mono size={12} color={colors.rose} onPress={() => { void stopChats(chats.filter(c => ['running','queued','needs_you'].includes(c.state))); }} style={{ marginLeft: 'auto' }}>stop all</Text>}</View>{items.map(c => <View key={c.id} style={{ flexDirection: 'row', alignItems: 'center', borderRadius: 14, backgroundColor: c.state === 'needs_you' ? colors.panel : 'transparent' }}><Pressable accessibilityRole="button" accessibilityLabel={`${c.title}, ${c.state}, ${c.agent}, ${age(c.updated_at)}`} onPress={() => nav.go({ screen: 'chat', id: c.id })} onLongPress={() => menu(c)} style={{ flex: 1, paddingVertical: 14, flexDirection: 'row', gap: 8 }}><Icon name={c.state === 'needs_you' ? 'question' : c.state === 'running' ? 'play' : 'chats'} size={17} color={c.state === 'needs_you' ? colors.amber : colors.muted} /><View style={{ flex: 1, gap: 5 }}><Text size={16} weight="medium">{c.title}</Text><Text mono muted size={12}>{store.data.projects.find(p => p.id === c.project_id)?.name ?? c.folder_path} · {c.agent} · {age(c.updated_at)}</Text>{c.step && <Text mono muted size={12}>{c.step}</Text>}</View>{c.debrief && !c.debrief_read_at && <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: colors.live }} />}</Pressable><IconButton name="more" label="chat options" onPress={() => menu(c)} /></View>)}</View>;
    })}{!chats.length && <Text muted style={{ paddingTop: 100, textAlign: 'center' }}>your chats land here</Text>}
    {scopeOpen && <Sheet title="scope" onClose={() => setScopeOpen(false)}><Button label="all projects" onPress={() => { setScope(undefined); setScopeOpen(false); }} />{store.data.projects.map(project => <Button key={project.id} label={project.name} onPress={() => { setScope(project.id); setScopeOpen(false); }} />)}</Sheet>}
    {renaming && <Sheet title="rename chat" onClose={() => setRenaming(undefined)}><Field accessibilityLabel="chat title" value={name} onChangeText={setName} autoFocus /><Button label="save" tone="live" disabled={!name.trim()} onPress={() => { void store.mutate('chats','update',{ id: renaming.id, title: name.trim() }); setRenaming(undefined); }} /></Sheet>}
  </Page>;
}
