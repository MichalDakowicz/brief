import { useImperativeHandle, useRef, useState, type Ref } from 'react';
import { View, type NativeSyntheticEvent, type ViewProps } from 'react-native';
import { requireNativeViewManager } from 'expo-modules-core';
import * as Clipboard from 'expo-clipboard';
import { useTextScale } from '../../ui/DisplayPreferences';
import { capturePasteCount, hasMultilineInsertion } from '../../lib/captureEditor';
import type { CaptureInputProps } from './CaptureInput';

type Editor = { focusEditor: () => Promise<void> };
type Edit = { text: string; revision: number };
type NativeProps = ViewProps & {
  ref?: Ref<Editor>;
  document: Edit;
  raw: boolean;
  editable: boolean;
  textScale: number;
  onEdit: (event: NativeSyntheticEvent<Edit>) => void;
  onSelection: (event: NativeSyntheticEvent<{ start: number; end: number }>) => void;
};
const NativeCapture = requireNativeViewManager<NativeProps>('BriefSystem', 'BriefCaptureView');

export function CaptureInput({ value, onChange, raw, editable, inputRef, onSelection, onPasteLines }: CaptureInputProps) {
  const editor = useRef<Editor>(null); const pasteRequest = useRef(0);
  const [revision, setRevision] = useState(0); const scale = useTextScale();
  useImperativeHandle(inputRef, () => ({ focus: () => { void editor.current?.focusEditor(); } }), []);
  return <View style={{ minHeight: 90, marginTop: 36, marginBottom: 12 }}>
    <NativeCapture ref={editor} document={{ text: value, revision }} raw={raw} editable={editable} textScale={scale} style={{ minHeight: 90 }} onSelection={event => onSelection?.(event.nativeEvent)} onEdit={event => {
      const next = event.nativeEvent; const request = ++pasteRequest.current;
      setRevision(next.revision); onChange(next.text);
      if (raw || !hasMultilineInsertion(value, next.text)) return;
      void Clipboard.getStringAsync().then(clipboard => {
        const count = capturePasteCount(value, next.text, clipboard);
        if (request === pasteRequest.current && count > 1) onPasteLines?.(count);
      }).catch(() => { /* Clipboard access is optional; editing still works. */ });
    }} />
  </View>;
}
