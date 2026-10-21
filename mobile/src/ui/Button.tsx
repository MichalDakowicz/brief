import { Pressable, StyleSheet, ActivityIndicator, type ViewStyle } from 'react-native';
import { colors } from '../design/tokens';
import { Text } from './Text';
import { Icon, type IconName } from './Icon';
import { BrandIcon } from './BrandIcon';

export function Button({ label, icon, brand, onPress, tone = 'plate', disabled, busy, style }: { label: string; icon?: IconName; brand?: 'google' | 'github'; onPress: () => void; tone?: 'plate' | 'live' | 'rose' | 'white' | 'outline' | 'ghost' | 'signout'; disabled?: boolean; busy?: boolean; style?: ViewStyle }) {
  const foreground = tone === 'live' && disabled ? colors.quiet : tone === 'live' || tone === 'white' ? colors.ground : tone === 'rose' ? colors.rose : colors.text;
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: disabled || busy, busy }} disabled={disabled || busy} onPress={onPress} style={({ pressed }) => [styles.base, tone === 'outline' && styles.outline, { backgroundColor: tone === 'ghost' || tone === 'outline' ? 'transparent' : tone === 'rose' ? colors.panel : tone === 'white' ? colors.text : tone === 'live' ? disabled ? colors.plate : colors.live : tone === 'signout' ? colors.signout : colors.plate, opacity: disabled && tone !== 'live' ? .42 : pressed ? .75 : 1 }, style]}>
    {busy ? <ActivityIndicator color={foreground} /> : brand ? <BrandIcon brand={brand} /> : icon && <Icon name={icon} size={18} color={foreground} />}
    <Text weight="medium" color={foreground}>{label}</Text>
  </Pressable>;
}
const styles = StyleSheet.create({ base: { minHeight: 52, borderRadius: 99, paddingHorizontal: 20, paddingVertical: 12, flexDirection: 'row', gap: 9, alignItems: 'center', justifyContent: 'center' }, outline: { borderWidth: 1, borderColor: colors.edge } });
