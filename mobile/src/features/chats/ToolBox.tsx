import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { colors } from '../../design/tokens';
import { Text } from '../../ui/Text';
import { Logo } from '../../ui/Logo';
import { useNavigation } from '../navigation/Navigation';
import { useData } from '../data/DataProvider';
import type { Message } from '../../lib/model';

export function ToolBox({ message }: { message: Message }) {
  const [open, setOpen] = useState(true); const nav = useNavigation(); const { data } = useData();
  const payload = message.payload; const ids = Array.isArray(payload.brief_ids) ? payload.brief_ids.filter((id): id is string => typeof id === 'string') : [];
  if (payload.server !== 'brief') return <Text mono muted size={12} selectable>{message.text}</Text>;
  return <View accessibilityLabel={`brief, ${String(payload.tool ?? 'tool')}, ${ids.length} found`} style={{ backgroundColor: colors.code, borderWidth: 1, borderColor: '#2C3036', boxShadow: 'inset 0 0 0 1px rgba(163,230,53,.08)', borderRadius: 16, overflow: 'hidden', marginVertical: 14 }}><Pressable accessibilityRole="button" onPress={() => setOpen(!open)} style={{ minHeight: 38, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 9, backgroundColor: colors.panel }}><Logo size={14} markOnly /><Text size={12} weight="semibold">brief</Text><Text mono muted size={12} style={{ flex: 1 }}>{String(payload.tool ?? 'tool')}</Text><Text mono color={payload.error ? colors.rose : colors.muted} size={12}>{payload.error ? 'error' : `${ids.length} found`}</Text></Pressable>{open && <View style={{ padding: 14, gap: 12 }}><Text selectable color={payload.error ? colors.rose : colors.secondary} size={14}>{message.text}</Text>{ids.map(id => <Text key={id} size={14} onPress={() => nav.go({ screen: 'brief', id })}>{data.briefs.find(b => b.id === id)?.text ?? id}</Text>)}</View>}</View>;
}
