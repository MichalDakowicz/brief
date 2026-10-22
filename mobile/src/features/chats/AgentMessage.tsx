import { Pressable, ScrollView, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { MarkdownText } from '../../ui/MarkdownText';
import { Text } from '../../ui/Text';
import { Icon } from '../../ui/Icon';
import { colors } from '../../design/tokens';
import { useUI } from '../../ui/UIProvider';

export function AgentMessage({ text }: { text: string }) {
  const ui = useUI();
  return <View style={{ gap: 12 }}>{text.split(/(```[\s\S]*?```)/g).filter(Boolean).map((part, index) => {
    if (part.startsWith('```')) {
      const newline = part.indexOf('\n'); const language = part.slice(3, newline).trim(); const code = part.slice(newline + 1, -3).replace(/\n$/, '');
      return <View key={index} style={{ backgroundColor: colors.code, borderRadius: 14, overflow: 'hidden' }}><View style={{ minHeight: 34, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><Text mono muted size={11}>{language}</Text><Pressable accessibilityRole="button" accessibilityLabel="copy code" onPress={() => { void Clipboard.setStringAsync(code); ui.toast({ text: 'copied' }); }} hitSlop={10}><Icon name="copy" size={15} /></Pressable></View><ScrollView horizontal contentContainerStyle={{ paddingHorizontal: 12, paddingBottom: 12 }}><Text mono selectable size={12} style={{ lineHeight: 18 }}>{code}</Text></ScrollView></View>;
    }
    const rows = part.trim().split('\n'); const table = rows.length > 1 && rows[0]?.includes('|') && /^\s*\|?\s*:?-{3}/.test(rows[1] ?? '');
    if (table) return <ScrollView key={index} horizontal><View>{rows.filter((_, i) => i !== 1).map((row, i) => <View key={i} style={{ flexDirection: 'row', borderBottomWidth: 1, borderColor: colors.line }}>{row.replace(/^\||\|$/g, '').split('|').map((cell, j) => <View key={j} style={{ minWidth: 110, maxWidth: 220, padding: 10, backgroundColor: i ? 'transparent' : colors.panel }}><MarkdownText size={13} weight={i ? 'regular' : 'semibold'}>{cell.trim()}</MarkdownText></View>)}</View>)}</View></ScrollView>;
    return <MarkdownText key={index} selectable size={15} style={{ lineHeight: 22.5 }}>{part.trim()}</MarkdownText>;
  })}</View>;
}
