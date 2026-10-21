import { useState } from 'react';
import { Pressable, StyleSheet, View, type ViewStyle } from 'react-native';
import { Icon, type IconName } from './Icon';
import { colors } from '../design/tokens';
import { Text } from './Text';

export function IconButton({ name, label, onPress, color = colors.secondary, size = 20, style, disabled }: { name: IconName; label: string; onPress: () => void; color?: string; size?: number; style?: ViewStyle; disabled?: boolean }) {
  const [focused, setFocused] = useState(false); const [hint, setHint] = useState(false);
  return <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled} aria-disabled={disabled} accessibilityState={{ disabled }} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} onPress={onPress} onLongPress={() => setHint(true)} onPressOut={() => { if (hint) setTimeout(() => setHint(false), 1400); }} style={({ pressed }) => [styles.button, { opacity: disabled ? .42 : 1, backgroundColor: pressed ? colors.raised : 'transparent', outlineWidth: focused ? 2 : 0, outlineColor: colors.live, outlineOffset: 3 }, style]}><Icon name={name} color={color} size={size} />{hint && <View pointerEvents="none" style={{ position: 'absolute', bottom: '100%', backgroundColor: colors.raised, borderRadius: 99, paddingHorizontal: 10, paddingVertical: 6 }}><Text mono size={11}>{label}</Text></View>}</Pressable>;
}
const styles = StyleSheet.create({ button: { minWidth: 44, minHeight: 44, borderRadius: 99, alignItems: 'center', justifyContent: 'center' } });
