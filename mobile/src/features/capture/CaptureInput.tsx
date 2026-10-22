import { useImperativeHandle, useLayoutEffect, useRef, useState, type ComponentRef, type Ref } from 'react';
import { TextInput, View, Text as NativeText, StyleSheet, type TextStyle } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { colors, fonts } from '../../design/tokens';
import { useTextScale } from '../../ui/DisplayPreferences';
import { capturePasteCount, hasMultilineInsertion, joinCaptureTitle, replaceCaptureTitle } from '../../lib/captureEditor';
import { CaptureTree } from './CaptureTree';

type Range = { start: number; end: number };
export type CaptureInputHandle = { focus: () => void };
export type CaptureInputProps = { value: string; onChange: (value: string) => void; raw: boolean; editable: boolean; inputRef?: Ref<CaptureInputHandle>; onSelection?: (range: Range) => void; onPasteLines?: (count: number) => void };

export function CaptureInput({ value, onChange, raw, editable, inputRef, onSelection, onPasteLines }: CaptureInputProps) {
  const scale = useTextScale(); const titleRef = useRef<ComponentRef<typeof TextInput>>(null); const notesRef = useRef<ComponentRef<typeof TextInput>>(null);
  const titleRange = useRef<Range>({ start: 0, end: 0 }); const notesRange = useRef<Range>({ start: 0, end: 0 });
  const pendingFocus = useRef<{ field: 'title' | 'notes'; offset: number } | null>(null);
  const pasteRequest = useRef(0);
  const [measuredRows, setMeasuredRows] = useState<{ y: number; height: number }[]>([]);
  const separator = value.indexOf('\n'); const hasNotes = !raw && separator >= 0;
  const title = raw || separator < 0 ? value : value.slice(0, separator);
  const notes = hasNotes ? value.slice(separator + 1) : ''; const lines = notes.split('\n');
  const rows = lines.map((_, index) => measuredRows[index] ?? { y: index * 30 * scale, height: 30 * scale });
  const titleStyle: TextStyle = { fontFamily: value ? fonts.medium : fonts.semibold, fontSize: (value ? raw ? 20 : 24 : 26) * scale, lineHeight: (raw ? 27 : 31) * scale, color: colors.text, includeFontPadding: false };
  const noteStyle: TextStyle = { fontFamily: fonts.regular, fontSize: 17 * scale, lineHeight: 30 * scale, color: colors.secondary, includeFontPadding: false };

  useImperativeHandle(inputRef, () => titleRef.current!, []);

  const checkPaste = (previous: string, next: string) => {
    const request = ++pasteRequest.current;
    if (raw || !hasMultilineInsertion(previous, next)) return;
    void Clipboard.getStringAsync().then(clipboard => {
      const count = capturePasteCount(previous, next, clipboard);
      if (request === pasteRequest.current && count > 1) onPasteLines?.(count);
    }).catch(() => { /* Clipboard access is optional; editing still works. */ });
  };

  useLayoutEffect(() => {
    const target = pendingFocus.current;
    if (!target) return;
    pendingFocus.current = null;
    // Wait for Android to apply the newly visible notes layout before requesting focus.
    requestAnimationFrame(() => {
      const input = target.field === 'title' ? titleRef.current : notesRef.current;
      input?.focus(); input?.setNativeProps({ selection: { start: target.offset, end: target.offset } });
    });
  }, [value, raw]);

  const changeTitle = (text: string) => {
    checkPaste(value, raw ? text : replaceCaptureTitle(value, text));
    if (raw) { onChange(text); return; }
    const newline = text.indexOf('\n');
    if (newline >= 0) {
      const caret = Math.max(0, titleRange.current.end + text.length - title.length - newline - 1);
      pendingFocus.current = { field: 'notes', offset: caret };
    }
    onChange(replaceCaptureTitle(value, text));
  };

  const addNote = (text: string) => {
    const { start, end } = titleRange.current;
    const next = `${text.slice(0, start)}\n${text.slice(end)}`;
    pendingFocus.current = { field: 'notes', offset: 0 };
    onChange(replaceCaptureTitle(value, next));
  };

  const joinTitle = () => {
    if (notesRange.current.start || notesRange.current.end) return;
    pendingFocus.current = { field: 'title', offset: title.length };
    onChange(joinCaptureTitle(value));
  };

  return <View style={{ minHeight: 90, marginTop: 36, marginBottom: 12 }}>
    <View style={{ paddingLeft: raw && value ? 22 * scale : 0 }}>
      {raw && !!value && <NativeText pointerEvents="none" accessible={false} style={[titleStyle, { position: 'absolute', color: colors.quiet }]}>{value.split('\n').map(() => '•').join('\n')}</NativeText>}
      <View style={{ minHeight: hasNotes ? undefined : 90 }}>
        {/* A matching text layout sizes the editor before Android can scroll its caret. */}
        <NativeText accessible={false} importantForAccessibility="no-hide-descendants" pointerEvents="none" textBreakStrategy="simple" style={[titleStyle, styles.measure]}>{title || 'what just hit you?'}</NativeText>
        <TextInput ref={titleRef} accessibilityLabel="what just hit you?" accessibilityHint={raw ? 'return adds a brief' : 'return adds a note'} placeholder="what just hit you?" placeholderTextColor={colors.quiet} multiline submitBehavior={raw ? 'newline' : 'submit'} onSubmitEditing={event => { if (!raw) addNote(event.nativeEvent.text); }} scrollEnabled={false} editable={editable} value={title} selectionColor={colors.live} cursorColor={colors.live} textBreakStrategy="simple" onChangeText={changeTitle} onSelectionChange={event => { titleRange.current = event.nativeEvent.selection; onSelection?.(titleRange.current); }} style={[titleStyle, styles.input]} />
      </View>
    </View>
    <View pointerEvents={hasNotes ? 'auto' : 'none'} importantForAccessibility={hasNotes ? 'auto' : 'no-hide-descendants'} accessibilityElementsHidden={!hasNotes} style={hasNotes ? { marginTop: 6 * scale } : { height: 0, opacity: 0, overflow: 'hidden' }}>
      <CaptureTree rows={rows} scale={scale} />
      <View style={{ marginLeft: 24 * scale }}>
        <View pointerEvents="none" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
          {lines.map((line, index) => <NativeText key={index} accessible={false} textBreakStrategy="simple" style={[noteStyle, styles.measure]} onLayout={event => {
            const { y, height } = event.nativeEvent.layout;
            setMeasuredRows(current => current[index]?.y === y && current[index]?.height === height ? current : Object.assign([...current], { [index]: { y, height } }));
          }}>{line || ' '}</NativeText>)}
        </View>
        <TextInput ref={notesRef} accessibilityLabel="brief notes" accessibilityHint="return adds a note" multiline scrollEnabled={false} editable={editable} value={notes} selectionColor={colors.live} cursorColor={colors.live} textBreakStrategy="simple" onChangeText={text => { const next = `${title}\n${text}`; checkPaste(value, next); onChange(next); }} onKeyPress={event => { if (event.nativeEvent.key === 'Backspace') joinTitle(); }} onSelectionChange={event => {
          notesRange.current = event.nativeEvent.selection;
          const { start, end } = notesRange.current; onSelection?.({ start: separator + 1 + start, end: separator + 1 + end });
        }} style={[noteStyle, styles.input]} />
      </View>
    </View>
  </View>;
}

const styles = StyleSheet.create({
  measure: { opacity: 0 },
  input: { ...StyleSheet.absoluteFill, padding: 0, textAlignVertical: 'top' },
});
