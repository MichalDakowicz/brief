import { Text as NativeText, StyleSheet, type TextProps } from 'react-native';
import { colors, fonts } from '../design/tokens';
import { useTextScale } from './DisplayPreferences';

type Props = TextProps & { mono?: boolean; muted?: boolean; size?: number; weight?: 'regular' | 'medium' | 'semibold'; color?: string };
export function Text({ mono, muted, size = 15, weight = 'regular', color, style, ...rest }: Props) {
  const scale = useTextScale();
  return <NativeText {...rest} style={[styles.text, { fontFamily: mono ? fonts.mono : fonts[weight], fontSize: size * scale, color: color ?? (muted ? colors.muted : colors.text) }, style]} />;
}
const styles = StyleSheet.create({ text: { lineHeight: undefined } });
