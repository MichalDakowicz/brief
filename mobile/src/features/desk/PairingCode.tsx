import { useRef, useState, type ComponentRef } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { colors } from '../../design/tokens';
import { Text } from '../../ui/Text';

export function PairingCode({ value, onChange, disabled }: { value: string; onChange: (value: string) => void; disabled?: boolean }) {
  const input = useRef<ComponentRef<typeof TextInput>>(null); const [focused, setFocused] = useState(false);
  return <Pressable accessibilityRole="none" onPress={() => input.current?.focus()}><TextInput ref={input} accessibilityLabel="six character pairing code" value={value} onChangeText={text => onChange(text.toUpperCase().replace(/[^A-Z2-9]/g, ''))} maxLength={6} autoCapitalize="characters" autoCorrect={false} autoFocus editable={!disabled} caretHidden onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} style={{ position: 'absolute', inset: 0, opacity: .01 }} /><View pointerEvents="none" style={{ flexDirection: 'row', gap: 8 }}>{Array.from({ length: 6 }, (_, index) => <View key={index} style={{ flex: 1, minHeight: 54, minWidth: 0, borderRadius: 12, borderWidth: 1, borderColor: focused && index === Math.min(5, value.length) ? colors.live : colors.edge, backgroundColor: colors.panel, alignItems: 'center', justifyContent: 'center' }}><Text mono size={22}>{value[index] ?? ''}</Text></View>)}</View></Pressable>;
}
