import { Pressable, StyleSheet, type ViewStyle } from 'react-native';
import { Icon, type IconName } from './Icon';
import { colors } from '../design/tokens';

export function IconButton({ name, label, onPress, color = colors.secondary, size = 20, style, disabled }: { name: IconName; label: string; onPress: () => void; color?: string; size?: number; style?: ViewStyle; disabled?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled} accessibilityState={{ disabled }} onPress={onPress} style={({ pressed }) => [styles.button, { opacity: disabled ? .42 : pressed ? .65 : 1 }, style]}><Icon name={name} color={color} size={size} /></Pressable>;
}
const styles = StyleSheet.create({ button: { minWidth: 44, minHeight: 44, borderRadius: 99, alignItems: 'center', justifyContent: 'center' } });
