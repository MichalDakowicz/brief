import { useState, type ComponentRef, type Ref } from 'react';
import { Platform, TextInput, View, Text as NativeText } from 'react-native';
import { colors, fonts } from '../../design/tokens';
import { useTextScale } from '../../ui/DisplayPreferences';

export type CaptureInputProps = { value: string; onChange: (value: string) => void; raw: boolean; editable: boolean; inputRef?: Ref<ComponentRef<typeof TextInput>>; onSelection?: (range: { start: number; end: number }) => void; onPasteLines?: (count: number) => void };
export function CaptureInput({ value, onChange, raw, editable, inputRef, onSelection }: CaptureInputProps) {
  const scale = useTextScale(); const [height, setHeight] = useState(90);
  const lines = value.split('\n');
  const text = <NativeText>{lines.map((line, i) => <NativeText key={i} style={{ fontFamily: i && !raw ? fonts.regular : fonts.medium, fontSize: (i && !raw ? 17 : 24) * scale, color: i && !raw ? colors.secondary : colors.text }}>{i ? '\n' : ''}{line}</NativeText>)}</NativeText>;
  return <View style={{ minHeight: 90, maxHeight: 210 * scale, marginTop: 36, marginBottom: 12, flexDirection: 'row' }}>
    <View pointerEvents="none" style={{ width: value.includes('\n') || raw ? 22 : 0, paddingTop: 7, gap: 7 }}>{lines.map((_, i) => <NativeText key={i} style={{ fontSize: 17 * scale, lineHeight: 24 * scale, color: colors.quiet }}>{raw ? '•' : i ? i === lines.length - 1 ? '└' : '├' : ''}</NativeText>)}</View>
    <TextInput ref={inputRef} accessibilityLabel="what just hit you?" accessibilityHint={raw ? 'return adds a brief' : 'return adds a note'} placeholder="what just hit you?" placeholderTextColor={colors.quiet} multiline editable={editable} selectionColor={colors.live} cursorColor={colors.live} onChangeText={onChange} onSelectionChange={event => onSelection?.(event.nativeEvent.selection)} onContentSizeChange={event => setHeight(event.nativeEvent.contentSize.height)} style={{ flex: 1, height: Math.max(90, Math.min(210 * scale, height)), fontFamily: value ? fonts.medium : fonts.semibold, fontSize: (value ? 24 : 26) * scale, lineHeight: 31 * scale, padding: 0, color: colors.text, textAlignVertical: 'top' }} {...(Platform.OS === 'android' ? { children: text } : { value })} />
  </View>;
}
