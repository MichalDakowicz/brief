import { useRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { colors } from '../design/tokens';
import { Icon, type IconName } from './Icon';
import { ToastGlyph } from './ToastGlyph';

export function ToastActionButton({ label, name, glyph, fill = colors.selected, ink = colors.text, run, hint, pause }: { label: string; name?: IconName; glyph?: 'retry' | 'notes'; fill?: string; ink?: string; run: () => void; hint: (label: string) => void; pause: (value: boolean) => void }) {
  const held = useRef(false);
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPressIn={() => { held.current = false; pause(true); }} onPressOut={() => pause(false)} onFocus={() => pause(true)} onBlur={() => pause(false)} onLongPress={() => { held.current = true; hint(label); }} onPress={() => { if (!held.current) run(); }} style={styles.target}><View style={[styles.face, { backgroundColor: fill }]}>{glyph ? <ToastGlyph kind={glyph} color={ink} /> : <Icon name={name!} size={18} color={ink} />}</View></Pressable>;
}
const styles = StyleSheet.create({ target: { width: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' }, face: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' } });
