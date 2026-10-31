import { useEffect, useRef, useState, type ComponentRef, type Ref } from 'react';
import { Platform, Pressable, StyleSheet, ActivityIndicator, View, type TextStyle, type ViewStyle } from 'react-native';
import { colors } from '../design/tokens';
import { Text } from './Text';
import { Icon, type IconName } from './Icon';
import { BrandIcon } from './BrandIcon';
import { useTextScale } from './DisplayPreferences';

export function Button({ ref, label, icon, brand, onPress, tone = 'plate', disabled, busy, style, labelStyle, confirmation = false, quietInitialFocus = false }: { ref?: Ref<ComponentRef<typeof View>>; label: string; icon?: IconName; brand?: 'google' | 'github'; onPress: () => void; tone?: 'plate' | 'live' | 'rose' | 'danger' | 'white' | 'outline' | 'ghost' | 'signout'; disabled?: boolean; busy?: boolean; style?: ViewStyle; labelStyle?: TextStyle; confirmation?: boolean; quietInitialFocus?: boolean }) {
  const foreground = tone === 'live' && disabled ? colors.quiet : tone === 'live' || tone === 'white' || tone === 'danger' ? colors.ground : tone === 'rose' ? colors.rose : colors.text;
  const [focused, setFocused] = useState(false);
  const quietFocus = useRef(quietInitialFocus);
  useEffect(() => {
    if (!quietInitialFocus || Platform.OS !== 'web') return;
    const keyboard = (event: KeyboardEvent) => { if (event.key === 'Tab') quietFocus.current = false; };
    document.addEventListener('keydown', keyboard, true);
    return () => document.removeEventListener('keydown', keyboard, true);
  }, [quietInitialFocus]);
  const textScale = useTextScale();
  return <Pressable ref={ref} accessibilityRole="button" accessibilityLabel={label} aria-disabled={disabled || busy} aria-busy={busy} accessibilityState={{ disabled: disabled || busy, busy }} disabled={disabled || busy} onFocus={() => { setFocused(!quietFocus.current); if (Platform.OS !== 'web') quietFocus.current = false; }} onBlur={() => setFocused(false)} onPress={onPress} style={({ pressed }) => [styles.base, confirmation && tone === 'plate' && styles.outline, tone === 'outline' && styles.outline, { backgroundColor: confirmation && pressed ? tone === 'danger' ? '#E5596D' : tone === 'signout' ? '#BF1830' : colors.panel : tone === 'ghost' || tone === 'outline' ? 'transparent' : tone === 'rose' ? colors.panel : tone === 'danger' ? colors.rose : tone === 'white' ? colors.text : tone === 'live' ? disabled ? colors.plate : colors.live : tone === 'signout' ? colors.signout : colors.plate, opacity: disabled && tone !== 'live' ? .42 : 1, outlineWidth: focused ? 2 : 0, outlineStyle: focused ? 'solid' : undefined, outlineColor: colors.live, outlineOffset: 3 }, style]}>
    {({ pressed }) => <>{pressed && !confirmation && <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: '#0000001A', borderRadius: 99 }]} />}
    {busy ? <ActivityIndicator color={foreground} /> : brand ? <BrandIcon brand={brand} /> : icon && <Icon name={icon} size={18} color={foreground} />}
    <Text size={confirmation ? textScale > 1.1 ? 18 / textScale : 14 : 15} weight={confirmation ? 'semibold' : 'medium'} color={tone === 'signout' ? '#FFFFFF' : foreground} style={labelStyle}>{label}</Text>
    </>}
  </Pressable>;
}
const styles = StyleSheet.create({ base: { minHeight: 52, borderRadius: 99, paddingHorizontal: 20, paddingVertical: 12, flexDirection: 'row', gap: 9, alignItems: 'center', justifyContent: 'center' }, outline: { borderWidth: 1, borderColor: colors.edge } });
