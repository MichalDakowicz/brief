import { Pressable, StyleSheet } from 'react-native';
import { colors } from '../design/tokens';
import { Text } from './Text';
import { Icon, type IconName } from './Icon';
import { KindIcon } from './KindIcon';
import type { Kind } from '../lib/model';

export function Chip({ label, selected, onPress, onLongPress, icon, kind, color, disabled }: { label: string; selected?: boolean; onPress: () => void; onLongPress?: () => void; icon?: IconName; kind?:Kind; color?: string; disabled?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ selected, disabled }} disabled={disabled} onPress={onPress} onLongPress={onLongPress} delayLongPress={400} style={[styles.chip, selected && styles.selected, disabled && { opacity: .42 }]}>{kind ? <KindIcon kind={kind} size={16} color={color??colors.secondary}/> : icon && <Icon name={icon} size={16} color={color ?? colors.secondary} />}<Text size={13}>{label}</Text></Pressable>;
}
const styles = StyleSheet.create({ chip: { minHeight: 32, borderRadius: 99, borderWidth: 1.5, borderColor: colors.edge, backgroundColor: colors.plate, paddingHorizontal: 11, paddingVertical: 6, flexDirection: 'row', alignItems: 'center', gap: 5 }, selected: { backgroundColor: colors.selected, borderColor: '#A3E63573' } });
