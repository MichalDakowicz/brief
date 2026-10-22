import { View } from 'react-native';
import type { Brief, Chat } from '../../lib/model';
import { colors } from '../../design/tokens';
import { useData } from '../data/DataProvider';
import { Sheet } from '../../ui/Sheet';
import { Text } from '../../ui/Text';
import { isBack, projectGroups } from './projectView';

export function ProjectFigures({ name, briefs, chats, chatFor, close }: { name: string; briefs: Brief[]; chats: Chat[]; chatFor: (brief: Brief) => Chat | undefined; close: () => void }) {
  const { data } = useData();
  const week = new Date(); week.setHours(0, 0, 0, 0); week.setDate(week.getDate() - (week.getDay() + 6) % 7);
  const groups = [...projectGroups(briefs, 'state', chatFor).filter(group => group.label !== 'finished'), { label: 'done', items: briefs.filter(b => b.state === 'done' && !b.archived && !isBack(chatFor(b))) }, { label: 'parked', items: briefs.filter(b => b.state === 'parked' && !b.archived && !isBack(chatFor(b))) }];
  const palette = [colors.amber, colors.live, '#22D3EE', colors.secondary, '#4A4F57', colors.edge];
  const doneThisWeek = new Set(data.brief_history.filter(event => briefs.some(b => b.id === event.brief_id) && Date.parse(String(event.created_at)) >= week.getTime() && (event.after_value as { state?: string } | null)?.state === 'done' && (event.before_value as { state?: string } | null)?.state !== 'done').map(event => event.brief_id)).size;
  const figures = [{ label: 'briefs', count: briefs.length }, { label: 'open glitches', count: briefs.filter(b => b.kind === 'glitch' && !b.archived && ['blocked', 'doing', 'open'].includes(b.state)).length }, { label: 'archived', count: briefs.filter(b => b.archived).length }, { label: 'runs this week', count: chats.filter(c => Date.parse(c.created_at) >= week.getTime()).length }, { label: 'agents used', count: new Set(chats.map(c => c.agent)).size }, { label: 'done this week', count: doneThisWeek }];
  return <Sheet title={`figures · ${name}`} heading={<Text mono muted size={13} style={{ marginBottom: 6 }}>figures · {name}</Text>} onClose={close}><Text mono muted size={12}>spread</Text><View style={{ flexDirection: 'row', height: 14, gap: 3, marginHorizontal: 6, marginTop: 4, marginBottom: 10 }}>{groups.filter(group => group.items.length).map(group => <View key={group.label} style={{ flex: group.items.length, borderRadius: 4, backgroundColor: palette[groups.indexOf(group)] }} />)}</View><View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 14, rowGap: 6, paddingHorizontal: 6 }}>{groups.map((group, i) => <View key={group.label} style={{ width: '45%', flexDirection: 'row', alignItems: 'center', gap: 7 }}><View style={{ width: 8, height: 8, borderRadius: 3, backgroundColor: palette[i] }} /><Text mono size={12} color={colors.secondary}>{group.label} {group.items.length}</Text></View>)}</View><Text mono muted size={12} style={{ marginTop: 10 }}>figures</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 14, paddingHorizontal: 6, paddingTop: 4, paddingBottom: 8 }}>{figures.map(figure => <View key={figure.label} style={{ width: '33.33%', gap: 2 }}><Text size={24} weight="semibold" style={{ letterSpacing: -.48 }}>{figure.count}</Text><Text mono muted size={11}>{figure.label}</Text></View>)}</View></Sheet>;
}
