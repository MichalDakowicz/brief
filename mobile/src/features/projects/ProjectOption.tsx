import { Pressable } from 'react-native';
import { colors } from '../../design/tokens';
import { Icon, type IconName } from '../../ui/Icon';
import { Text } from '../../ui/Text';

export function ProjectOption({ label, icon, onPress }: { label: string; icon: IconName; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => ({ minHeight: 52, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 14, flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: pressed ? colors.raised : 'transparent' })}><Icon name={icon} size={20} /><Text size={17}>{label}</Text></Pressable>;
}
