import { Pressable, StyleSheet } from 'react-native';
import { visual } from '@brief/ui';
import { colors } from '../design/tokens';
import { Text } from './Text';
import { Icon, type IconName } from './Icon';
import { KindIcon } from './KindIcon';
import type { Kind } from '../lib/model';
import type { ReactNode } from 'react';

export function Chip({ label, selected, onPress, onLongPress, icon, kind, color, disabled, leading, detail, dashed = false }: { label: string; selected?: boolean; onPress: () => void; onLongPress?: () => void; icon?: IconName; kind?: Kind; color?: string; disabled?: boolean; leading?: ReactNode; detail?: string; dashed?: boolean }) {
  return <Pressable accessibilityRole="button" aria-pressed={selected} aria-disabled={disabled} accessibilityState={{ selected, disabled }} disabled={disabled} onPress={onPress} onLongPress={onLongPress} delayLongPress={400} style={({ pressed }) => [styles.chip, selected && styles.selected, dashed && { borderStyle: 'dashed' }, pressed && { backgroundColor: colors.raised }, disabled && { opacity: .42 }]}>
    {leading ?? (kind ? <KindIcon kind={kind} size={visual.chipIcon} color={color ?? colors.secondary} /> : icon && <Icon name={icon} size={visual.chipIcon} color={color ?? colors.secondary} />)}
    <Text size={visual.chipText} color={color}>{label}</Text>
    {detail && <Text mono size={11} color={colors.live}>{detail}</Text>}
  </Pressable>;
}
const styles = StyleSheet.create({
  chip: { minHeight: visual.chipHeight, borderRadius: visual.pillRadius, borderWidth: 1, borderColor: colors.edge, backgroundColor: colors.plate, paddingHorizontal: visual.chipPadding, paddingVertical: 5, flexDirection: 'row', alignItems: 'center', gap: visual.chipGap },
  selected: { backgroundColor: colors.selected, borderColor: visual.selectedBorder },
});
