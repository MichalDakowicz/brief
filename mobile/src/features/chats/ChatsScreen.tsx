import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useData } from '../data/DataProvider';
import { useNavigation } from '../navigation/Navigation';
import { Page } from '../../ui/Page';
import { Text } from '../../ui/Text';
import { Chip } from '../../ui/Chip';
import { Icon } from '../../ui/Icon';
import { IconButton } from '../../ui/IconButton';
import { Field } from '../../ui/Field';
import { colors } from '../../design/tokens';
import { age, type Chat } from '../../lib/model';
import { useUI } from '../../ui/UIProvider';

export function ChatsScreen() {
  const store = useData(); const nav = useNavigation(); const ui = useUI(); const [query, setQuery] = useState(''); const [scope, setScope] = useState<string>();
  const chats = store.data.chats.filter(c => (!scope || c.project_id === scope) && c.title.toLowerCase().includes(query.toLowerCase())).sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  const menu = (chat: Chat) => ui.menu(chat.title, [{ label: 'open', icon: 'chats', action: () => nav.go({ screen: 'chat', id: chat.id }) }, { label: 'stop', icon: 'removal', destructive: true, disabled: !['running','queued','needs_you'].includes(chat.state), detail: !['running','queued','needs_you'].includes(chat.state) ? 'not running' : undefined, action: () => { void ui.confirm({ title: 'stop the agent?', body: 'it stops after the step it is on.', keep: 'keep running', action: 'stop' }).then(ok => { if (ok) void store.mutate('chats', 'update', { id: chat.id, stop_requested_at: new Date().toISOString() }); }); } }]);
  return <Page title="chats" subtitle={String(chats.length)} action={<IconButton name="plus" label="new chat" onPress={() => nav.go({ screen: 'new-chat' })} />}><Field accessibilityLabel="search chats" placeholder="search chats" value={query} onChangeText={setQuery} /><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}><Chip label="all projects" selected={!scope} onPress={() => setScope(undefined)} />{store.data.projects.map(p => <Chip key={p.id} label={p.name} selected={scope === p.id} onPress={() => setScope(p.id)} />)}</View>
    {(['needs you','on it','lately'] as const).map(section => {
      const items = chats.filter(c => section === 'needs you' ? c.state === 'needs_you' : section === 'on it' ? c.state === 'running' || c.state === 'queued' : ['done','stopped','failed'].includes(c.state));
      return !items.length ? null : <View key={section} style={{ gap: 4 }}><Text size={15} weight="semibold" color={section === 'needs you' ? colors.amber : colors.text} style={{ paddingVertical: 12 }}>{section}</Text>{items.map(c => <View key={c.id} style={{ flexDirection: 'row', alignItems: 'center', borderRadius: 14, backgroundColor: c.state === 'needs_you' ? colors.panel : 'transparent' }}><Pressable accessibilityRole="button" accessibilityLabel={`${c.title}, ${c.state}, ${c.agent}, ${age(c.updated_at)}`} onPress={() => nav.go({ screen: 'chat', id: c.id })} onLongPress={() => menu(c)} style={{ flex: 1, paddingVertical: 14, flexDirection: 'row', gap: 8 }}><Icon name={c.state === 'needs_you' ? 'question' : c.state === 'running' ? 'play' : 'chats'} size={17} color={c.state === 'needs_you' ? colors.amber : colors.muted} /><View style={{ flex: 1, gap: 5 }}><Text size={16} weight="medium">{c.title}</Text><Text mono muted size={12}>{store.data.projects.find(p => p.id === c.project_id)?.name ?? c.folder_path} · {c.agent} · {age(c.updated_at)}</Text>{c.step && <Text mono muted size={12}>{c.step}</Text>}</View>{c.debrief && !c.debrief_read_at && <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: colors.live }} />}</Pressable><IconButton name="more" label="chat options" onPress={() => menu(c)} /></View>)}</View>;
    })}{!chats.length && <Text muted style={{ paddingTop: 100, textAlign: 'center' }}>your chats land here</Text>}
  </Page>;
}
