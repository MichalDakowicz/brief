import { useState } from 'react';
import { View, Pressable } from 'react-native';
import type { Brief } from '../../lib/model';
import { kinds } from '../../lib/model';
import { Text } from '../../ui/Text';
import { Button } from '../../ui/Button';
import { IconButton } from '../../ui/IconButton';
import { useBriefActions } from './useBriefActions';
import { BriefRow } from './BriefRow';
import { useNavigation } from '../navigation/Navigation';
import { AnswerSheet } from './AnswerSheet';
import { FileSheet } from './FileSheet';
import { useData } from '../data/DataProvider';
import { colors } from '../../design/tokens';

export function BriefList({ briefs, view = 'state', filing = false }: { briefs: Brief[]; view?: 'state' | 'kind' | 'days'; filing?: boolean }) {
  const store = useData(); const nav = useNavigation(); const actions = useBriefActions();
  const [held, setHeld] = useState<string[]>([]); const [answerId, setAnswerId] = useState<string>(); const [fileIds, setFileIds] = useState<string[]>(); const [folded, setFolded] = useState<string[]>([]);
  const groups = view === 'kind' ? kinds.map(k => ({ label: k, items: briefs.filter(b => b.kind === k) })) : view === 'days' ? [...new Set(briefs.map(b => b.created_at.slice(0, 10)))].sort().reverse().map(day => ({ label: day, items: briefs.filter(b => b.created_at.startsWith(day)) })) : [
    { label: 'needs you', items: briefs.filter(b => b.state === 'blocked' && !b.archived) }, { label: 'on it', items: briefs.filter(b => b.state === 'doing' && !b.archived) }, { label: filing ? 'to brief' : 'up next', items: briefs.filter(b => b.state === 'open' && !b.archived) }, { label: 'finished', items: briefs.filter(b => b.state === 'done' || b.state === 'parked' || b.archived) },
  ];
  return <View style={{ gap: 16 }}>{groups.filter(g => g.items.length).map(group => <View key={group.label} style={{ gap: 2 }}><Pressable accessibilityRole="button" accessibilityLabel={`${group.label}, ${group.items.length}, ${folded.includes(group.label) ? 'expand' : 'collapse'}`} onPress={() => setFolded(old => old.includes(group.label) ? old.filter(v => v !== group.label) : [...old, group.label])} style={{ minHeight: 38, flexDirection: 'row', alignItems: 'center', gap: 9 }}><Text size={15} weight="semibold" color={group.label === 'needs you' ? colors.amber : colors.text}>{group.label}</Text><Text mono muted size={12}>{group.items.length}</Text></Pressable>{!folded.includes(group.label) && group.items.map(brief => <View key={brief.id}><BriefRow brief={brief} held={held.includes(brief.id)} onHold={() => setHeld(old => old.includes(brief.id) ? old.filter(id => id !== brief.id) : [...old, brief.id])} onMenu={() => actions.menu(brief)} file={filing && !brief.project_id ? () => setFileIds([brief.id]) : undefined} />{brief.state === 'blocked' && store.data.questions.some(q => q.brief_id === brief.id && !q.answered_at && !q.dismissed_at) && <View style={{ paddingLeft: 40, alignItems: 'flex-start' }}><Button label="choices" onPress={() => setAnswerId(brief.id)} style={{ minHeight: 32, paddingVertical: 4 }} /></View>}</View>)}</View>)}
    {!!held.length && <View style={{ padding: 8, gap: 8, flexDirection: 'row', flexWrap: 'wrap', backgroundColor: colors.panel, borderRadius: 20 }}><Text mono muted size={12}>{held.length} held</Text><Button label="file" tone="live" onPress={() => setFileIds(held)} /><Button label="send" onPress={() => nav.go({ screen: 'new-chat', briefIds: held })} /><Button label="copy" onPress={() => { void actions.copy(briefs.filter(b => held.includes(b.id))); }} /><Button label="set state" onPress={() => actions.setState(briefs.filter(b => held.includes(b.id)))} /><Button label="drop" tone="rose" onPress={() => { void actions.drop(briefs.filter(b => held.includes(b.id))); setHeld([]); }} /><IconButton name="close" label="clear held" onPress={() => setHeld([])} /></View>}
    {answerId && <AnswerSheet questions={store.data.questions.filter(q => q.brief_id === answerId && !q.answered_at && !q.dismissed_at)} onClose={() => setAnswerId(undefined)} />}{fileIds && <FileSheet ids={fileIds} onClose={() => { setFileIds(undefined); setHeld([]); }} />}
  </View>;
}
