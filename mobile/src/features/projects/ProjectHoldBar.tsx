import { Pressable, View } from 'react-native';
import { colors } from '../../design/tokens';
import { Icon, type IconName } from '../../ui/Icon';
import { Text } from '../../ui/Text';

export function ProjectHoldBar({ count, clear, send, state, move, copy, drop }: { count: number; clear: () => void; send: () => void; state: () => void; move: () => void; copy: () => void; drop: () => void }) {
  const actions: { name: IconName; label: string; action: () => void }[] = [{ name: 'send', label: 'send held briefs to agent', action: send }, { name: 'check', label: 'set state of held briefs', action: state }, { name: 'projects', label: 'move held briefs', action: move }, { name: 'copy', label: 'copy held briefs', action: copy }, { name: 'drop', label: 'drop held briefs', action: drop }];
  return <View accessibilityRole="toolbar" accessibilityLabel="held briefs" style={{ minHeight: 56, flexDirection: 'row', flexWrap: 'wrap', gap: 6, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 7, paddingVertical: 6, marginHorizontal: 8, borderRadius: 28, backgroundColor: colors.plate, borderWidth: 1, borderColor: colors.edge }}>
    <Pressable accessibilityRole="button" accessibilityLabel={`${count} held, let go`} onPress={clear} style={{ minHeight: 42, paddingHorizontal: 9, flexDirection: 'row', gap: 4, alignItems: 'center', borderRadius: 99, backgroundColor: colors.raised }}><Text mono size={14}>{count}</Text><Icon name="close" size={18} /></Pressable>
    {actions.map(item => <Pressable key={item.name} accessibilityRole="button" accessibilityLabel={item.label} onPress={item.action} style={({ pressed }) => ({ width: 42, height: 42, borderRadius: 99, backgroundColor: pressed ? colors.pressed : colors.raised, alignItems: 'center', justifyContent: 'center' })}><Icon name={item.name} size={18} /></Pressable>)}
  </View>;
}
