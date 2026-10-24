import { useState, type ComponentRef, type Ref } from 'react';
import { Pressable, StyleSheet, ActivityIndicator, View, type ViewStyle } from 'react-native';
import { colors } from '../design/tokens';
import { Text } from './Text';
import { Icon, type IconName } from './Icon';
import { BrandIcon } from './BrandIcon';

export function Button({ ref, label, icon, brand, onPress, tone = 'plate', disabled, busy, style }: { ref?: Ref<ComponentRef<typeof View>>; label: string; icon?: IconName; brand?: 'google' | 'github'; onPress: () => void; tone?: 'plate' | 'live' | 'rose' | 'danger' | 'white' | 'outline' | 'ghost' | 'signout'; disabled?: boolean; busy?: boolean; style?: ViewStyle }) {
  const foreground = tone === 'live' && disabled ? colors.quiet : tone === 'live' || tone === 'white' || tone === 'danger' ? colors.ground : tone === 'rose' ? colors.rose : colors.text;
  const [focused, setFocused] = useState(false);
  return <Pressable ref={ref} accessibilityRole="button" accessibilityLabel={label} aria-disabled={disabled || busy} aria-busy={busy} accessibilityState={{ disabled: disabled || busy, busy }} disabled={disabled || busy} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} onPress={onPress} style={[styles.base, tone === 'outline' && styles.outline, { backgroundColor: tone === 'ghost' || tone === 'outline' ? 'transparent' : tone === 'rose' ? colors.panel : tone === 'danger' ? colors.rose : tone === 'white' ? colors.text : tone === 'live' ? disabled ? colors.plate : colors.live : tone === 'signout' ? colors.signout : colors.plate, opacity: disabled && tone !== 'live' ? .42 : 1, outlineWidth: focused ? 2 : 0, outlineColor: colors.live, outlineOffset: 3 }, style]}>
    {({ pressed }) => <>{pressed && <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: '#0000001A', borderRadius: 99 }]} />}
    {busy ? <ActivityIndicator color={foreground} /> : brand ? <BrandIcon brand={brand} /> : icon && <Icon name={icon} size={18} color={foreground} />}
    <Text weight="medium" color={foreground}>{label}</Text>
    </>}
  </Pressable>;
}
const styles = StyleSheet.create({ base: { minHeight: 52, borderRadius: 99, paddingHorizontal: 20, paddingVertical: 12, flexDirection: 'row', gap: 9, alignItems: 'center', justifyContent: 'center' }, outline: { borderWidth: 1, borderColor: colors.edge } });
