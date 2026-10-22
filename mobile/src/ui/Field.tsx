import { useState, type ComponentRef, type Ref } from 'react';
import { TextInput, StyleSheet, type TextInputProps } from 'react-native';
import { colors, fonts } from '../design/tokens';

export function Field({ invalid, ...props }: TextInputProps & { invalid?: boolean; ref?: Ref<ComponentRef<typeof TextInput>> }) {
  const [focused, setFocused] = useState(false);
  return <TextInput placeholderTextColor={colors.quiet} selectionColor={colors.live} cursorColor={colors.live} {...props} onFocus={event => { setFocused(true); props.onFocus?.(event); }} onBlur={event => { setFocused(false); props.onBlur?.(event); }} style={[styles.field, { borderColor: invalid ? colors.rose : focused ? '#A3E63599' : colors.edge }, props.style]} />;
}
const styles = StyleSheet.create({ field: { minHeight: 52, paddingHorizontal: 18, paddingVertical: 14, borderRadius: 26, backgroundColor: colors.panel, borderWidth: 1, borderColor: colors.edge, fontFamily: fonts.regular, fontSize: 16, color: colors.text } });
