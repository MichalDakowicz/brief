import { useEffect, useRef, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { colors, fonts } from '../../design/tokens';
import { Text } from '../../ui/Text';
import { Icon } from '../../ui/Icon';
import { VoiceButton } from './VoiceButton';
import { useUI } from '../../ui/UIProvider';

type Props = { text: string; onText: (text: string) => void; send: () => void; access: string; onAccess: () => void; model: string; onModel?: () => void; attach?: () => void; busy?: boolean; disabled?: boolean; placeholder?: string };
export function ChatComposer({ text, onText, send, access, onAccess, model, onModel, attach, busy, disabled, placeholder = 'reply to the agent' }: Props) {
  const [height, setHeight] = useState(70);
  const ui = useUI(); const current = useRef(text); const mounted = useRef(false);
  useEffect(() => { current.current = text; }, [text]);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  const menu = () => ui.menu('composer', [{ label: 'discard draft', icon: 'drop', destructive: true, disabled: busy || !text.length, detail: !text.length ? 'draft is empty' : undefined, action: () => {
    const snapshot = text;
    void ui.confirm({ title: 'throw this draft away?', body: 'what you typed in the composer is gone.', keep: 'keep editing', action: 'discard' }).then(answer => { if (answer && mounted.current && current.current === snapshot) onText(''); });
  } }]);
  return <View style={{ backgroundColor: colors.panel, borderRadius: 24, overflow: 'hidden' }}>
    <TextInput accessibilityLabel={placeholder} accessibilityHint="return adds a line; send sends" placeholder={placeholder} placeholderTextColor={colors.quiet} selectionColor={colors.live} cursorColor={colors.live} multiline value={text} onChangeText={onText} editable={!busy} onContentSizeChange={event => setHeight(event.nativeEvent.contentSize.height)} style={{ minHeight: 70, height: Math.max(70, Math.min(160, height)), padding: 16, fontFamily: fonts.regular, fontSize: 15, lineHeight: 22, color: colors.text, textAlignVertical: 'top' }} />
    <View style={{ minHeight: 54, paddingHorizontal: 8, paddingVertical: 6, flexDirection: 'row', alignItems: 'center', gap: 8, borderTopWidth: 1, borderColor: colors.line }}>
      {attach && <Pressable accessibilityRole="button" accessibilityLabel="attach" onPress={attach} hitSlop={5} style={{ width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' }}><Icon name="plus" size={18} /></Pressable>}
      <Pressable accessibilityRole="button" accessibilityLabel="composer options" onPress={menu} style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' }}><Icon name="more" size={18} /></Pressable>
      <Text mono muted size={12} accessibilityRole="button" onPress={onAccess}>{access} ›</Text>
      <Text mono muted size={12} accessibilityRole={onModel ? 'button' : undefined} onPress={onModel} style={{ flex: 1 }}>{model}{onModel ? ' ›' : ''}</Text>
      <VoiceButton text={text} onText={onText} />
      <Pressable accessibilityRole="button" accessibilityLabel={busy ? 'sending' : 'send'} aria-disabled={disabled || busy} aria-busy={busy} accessibilityState={{ disabled: disabled || busy, busy }} disabled={disabled || busy} onPress={send} hitSlop={3} style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: disabled || busy ? colors.selected : colors.live, alignItems: 'center', justifyContent: 'center' }}><Icon name="send" size={18} color={disabled || busy ? colors.quiet : colors.ground} /></Pressable>
    </View>
  </View>;
}
