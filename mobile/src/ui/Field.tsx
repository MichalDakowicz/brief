import { TextInput, StyleSheet, type TextInputProps } from 'react-native';
import { colors, fonts } from '../design/tokens';

export function Field(props: TextInputProps) {
  return <TextInput placeholderTextColor={colors.quiet} selectionColor={colors.live} {...props} style={[styles.field, props.style]} />;
}
const styles = StyleSheet.create({ field: { minHeight: 52, paddingHorizontal: 18, paddingVertical: 14, borderRadius: 26, backgroundColor: colors.panel, borderWidth: 1, borderColor: colors.edge, fontFamily: fonts.regular, fontSize: 16, color: colors.text } });
