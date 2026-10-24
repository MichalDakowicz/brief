import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Animated, Keyboard, Platform, Pressable, TextInput, View } from 'react-native';
import { colors } from '../../design/tokens';
import { kinds, type Kind } from '../../lib/model';
import { Text } from '../../ui/Text';
import { Icon } from '../../ui/Icon';
import { Chip } from '../../ui/Chip';
import { Button } from '../../ui/Button';
import { useReducedMotion } from '../../ui/useReducedMotion';
import { CaptureInput } from '../capture/CaptureInput';

export function ProjectCapture({ name, text, setText, kind, setKind, busy, drop, kindOrder = kinds, onExpanded }: { name: string; text: string; setText: (text: string) => void; kind: Kind; setKind: (kind: Kind) => void; busy: boolean; drop: () => Promise<boolean>; kindOrder?: readonly Kind[]; onExpanded: (expanded: boolean) => void }) {
  const [expanded, setExpanded] = useState(false); const reduced = useReducedMotion();
  const container = useRef<ComponentRef<typeof View>>(null);
  const input = useRef<ComponentRef<typeof TextInput>>(null); const [grow] = useState(() => new Animated.Value(0));
  useEffect(() => { onExpanded(expanded); Animated.timing(grow, { toValue: expanded ? 1 : 0, duration: reduced ? 0 : 220, useNativeDriver: false }).start(); }, [expanded, grow, reduced, onExpanded]);
  useEffect(() => { if (expanded) { input.current?.focus(); if (Platform.OS === 'web') (container.current as unknown as HTMLElement)?.querySelector<HTMLElement>('[contenteditable=true]')?.focus(); } }, [expanded]);
  const submit = async () => { try { if (await drop()) { setExpanded(false); Keyboard.dismiss(); } } catch { /* Keep the draft open when saving fails. */ } };
  return expanded ? <Animated.View ref={container} style={{ gap: 14, minHeight: grow.interpolate({ inputRange: [0, 1], outputRange: [50, 190] }) }}>
    <CaptureInput value={text} onChange={setText} raw={false} editable={!busy} inputRef={input} />
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Text mono muted size={13} style={{ flex: 1 }}>return · new note</Text><Button label="drop" icon="dump" tone="live" busy={busy} disabled={!text.trim()} onPress={() => { void submit(); }} style={{ minHeight: 44, paddingVertical: 8, paddingHorizontal: 18 }} /></View>
    <View style={{ gap: 9 }}><Text mono muted size={13}>kind it</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>{kindOrder.map(value => <Chip key={value} kind={value} label={value} selected={kind === value} onPress={() => setKind(value)} />)}</View></View>
  </Animated.View> : <Pressable accessibilityRole="button" accessibilityLabel={`drop into ${name}`} onPress={() => setExpanded(true)} style={{ minHeight: 50, borderRadius: 99, borderWidth: 1, borderColor: '#2C3036', backgroundColor: colors.panel, flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 18, paddingRight: 5 }}><Text mono size={16} color={colors.live}>›</Text><Text size={16} color={text ? colors.text : colors.quiet} numberOfLines={1} style={{ flex: 1 }}>{text || `drop into ${name}…`}</Text><View style={{ minHeight: 40, borderRadius: 99, borderWidth: 1, borderColor: '#2C3036', paddingLeft: 12, paddingRight: 14, backgroundColor: colors.plate, flexDirection: 'row', alignItems: 'center', gap: 6 }}><Icon name="dump" size={16} color={colors.quiet} /><Text size={14} weight="semibold" color={colors.quiet}>drop</Text></View></Pressable>;
}
