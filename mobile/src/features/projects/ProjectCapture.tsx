import { CaptureKindChoices, ProjectCapturePrompt } from '@brief/ui';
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
import { DraftPicture } from '../capture/DraftPicture';
import { usePicturePicker } from '../briefs/PictureProvider';
import { draftPhoto, type DraftPhoto } from '../../lib/draftPicture';
import { IconButton } from '../../ui/IconButton';
import { useUI } from '../../ui/UIProvider';
import * as Clipboard from 'expo-clipboard';

export function ProjectCapture({ name, text, setText, kind, setKind, picture, setPicture, busy, drop, kindOrder = kinds, onExpanded }: { name: string; text: string; setText: (text: string) => void; kind: Kind; setKind: (kind: Kind) => void; picture: DraftPhoto | null; setPicture: (picture: DraftPhoto | null) => void; busy: boolean; drop: () => Promise<boolean>; kindOrder?: readonly Kind[]; onExpanded: (expanded: boolean) => void }) {
  const [expanded, setExpanded] = useState(false); const reduced = useReducedMotion();
  const pick = usePicturePicker(); const ui = useUI();
  const [selection, setSelection] = useState({ start: 0, end: 0 });
  const container = useRef<ComponentRef<typeof View>>(null);
  const input = useRef<ComponentRef<typeof TextInput>>(null); const [grow] = useState(() => new Animated.Value(0));
  useEffect(() => { onExpanded(expanded); Animated.timing(grow, { toValue: expanded ? 1 : 0, duration: reduced !== false ? 0 : 220, useNativeDriver: false }).start(); }, [expanded, grow, reduced, onExpanded]);
  useEffect(() => { if (expanded) { input.current?.focus(); if (Platform.OS === 'web') (container.current as unknown as HTMLElement)?.querySelector<HTMLElement>('[contenteditable=true]')?.focus(); } }, [expanded]);
  const submit = async () => { try { if (await drop()) { setExpanded(false); Keyboard.dismiss(); } } catch { /* Keep the draft open when saving fails. */ } };
  return expanded ? <Animated.View ref={container} style={{ gap: 14, minHeight: grow.interpolate({ inputRange: [0, 1], outputRange: [50, 190] }) }}>
    {selection.end > selection.start && <View accessibilityRole="toolbar" style={{ flexDirection: 'row', gap: 8 }}>{['**', '*'].map(mark => <Button key={mark} label={mark === '**' ? 'bold' : 'italic'} onPress={() => { setText(text.slice(0, selection.start) + mark + text.slice(selection.start, selection.end) + mark + text.slice(selection.end)); setSelection({ start: 0, end: 0 }); }} />)}<Button label="copy" onPress={() => { void Clipboard.setStringAsync(text.slice(selection.start, selection.end)).catch(error => ui.toast({ text: String(error), tone: 'error' })); }} /></View>}
    <CaptureInput value={text} onChange={setText} raw={false} editable={!busy} inputRef={input} onSelection={setSelection} />
    {picture && <DraftPicture picture={picture} onChange={setPicture} />}
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><IconButton name="picture" label="add picture" disabled={busy} onPress={() => { void pick().then(asset => { if (asset?.base64) setPicture(draftPhoto(asset)); }).catch(error => ui.toast({ text: String(error), tone: 'error' })); }} style={{ backgroundColor: colors.plate, borderWidth: 1, borderColor: colors.edge }} /><Text mono muted size={12} style={{ flex: 1 }}>return · new note</Text><Button label="drop" icon="dump" tone="live" busy={busy} disabled={!text.trim() && !picture} onPress={() => { void submit(); }} style={{ minHeight: 40, paddingVertical: 8, paddingHorizontal: 12 }} /></View>
    <View style={{ gap: 9 }}><Text mono muted size={13}>kind it</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}><CaptureKindChoices order={kindOrder} selected={kind} onChoose={setKind} render={choice => <Chip kind={choice.kind} label={choice.kind} selected={choice.selected} onPress={choice.onPress} />} /></View></View>
  </Animated.View> : <ProjectCapturePrompt name={name} draft={text} onPress={() => setExpanded(true)} render={({ label, accessibleLabel, hasDraft, onPress }) => <Pressable accessibilityRole="button" accessibilityLabel={accessibleLabel} onPress={onPress} style={{ minHeight: 50, borderRadius: 99, borderWidth: 1, borderColor: '#2C3036', backgroundColor: colors.panel, flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 18, paddingRight: 5 }}><Text mono size={16} color={colors.live}>›</Text><Text size={16} color={hasDraft ? colors.text : colors.quiet} numberOfLines={1} style={{ flex: 1 }}>{label}</Text><View style={{ minHeight: 40, borderRadius: 99, borderWidth: 1, borderColor: '#2C3036', paddingLeft: 12, paddingRight: 14, backgroundColor: colors.plate, flexDirection: 'row', alignItems: 'center', gap: 6 }}><Icon name="dump" size={16} color={colors.quiet} /><Text size={14} weight="semibold" color={colors.quiet}>drop</Text></View></Pressable>} />;
}
