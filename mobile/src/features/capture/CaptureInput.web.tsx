import { useLayoutEffect, useRef } from 'react';
import { colors, fonts } from '../../design/tokens';
import { useTextScale } from '../../ui/DisplayPreferences';
import type { CaptureInputProps } from './CaptureInput';

export function CaptureInput({ value, onChange, raw, editable, onSelection, onPasteLines }: CaptureInputProps) {
  const editor = useRef<HTMLDivElement>(null); const selection = useRef<{ start: number; end: number } | null>(null); const composing = useRef(false); const scale = useTextScale();
  const readSelection = () => {
    const node = editor.current; const current = window.getSelection(); if (!node || !current?.rangeCount || !node.contains(current.anchorNode)) return;
    const range = current.getRangeAt(0); const before = range.cloneRange(); before.selectNodeContents(node); before.setEnd(range.startContainer, range.startOffset);
    const start = before.toString().length; const next = { start, end: start + range.toString().length }; selection.current = next; onSelection?.(next);
  };
  useLayoutEffect(() => {
    const node = editor.current; if (!node || composing.current) return;
    const saved = selection.current; const focused = document.activeElement === node;
    const children: Node[] = [];
    value.split('\n').forEach((line, i, lines) => {
      if (i) children.push(document.createTextNode('\n'));
      const span = document.createElement('span'); span.textContent = line;
      span.style.fontFamily = i && !raw ? fonts.regular : fonts.medium;
      span.style.fontSize = `${(i && !raw ? 17 : 24) * scale}px`;
      span.style.color = i && !raw ? colors.secondary : colors.text;
      if (raw || i) span.dataset.captureGutter = raw ? '•' : i === lines.length - 1 ? '└' : '├';
      children.push(span);
    });
    node.replaceChildren(...children);
    if (!focused || !saved) return;
    const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT); let text: Node | null; let offset = 0; const range = document.createRange(); let started = false;
    while ((text = walker.nextNode())) { const length = text.textContent?.length ?? 0; if (!started && saved.start <= offset + length) { range.setStart(text, Math.max(0, saved.start - offset)); started = true; } if (started && saved.end <= offset + length) { range.setEnd(text, Math.max(0, saved.end - offset)); const current = window.getSelection(); current?.removeAllRanges(); current?.addRange(range); return; } offset += length; }
    range.selectNodeContents(node); range.collapse(false); const current = window.getSelection(); current?.removeAllRanges(); current?.addRange(range);
  }, [value, raw, scale]);
  const change = () => { readSelection(); onChange(editor.current?.textContent?.replace(/\r/g, '') ?? ''); };
  const insert = (text: string) => {
    const current = window.getSelection(); const node = editor.current;
    if (!node || !current?.rangeCount) return;
    const range = current.getRangeAt(0); if (!node.contains(range.commonAncestorContainer)) return;
    range.deleteContents(); const added = document.createTextNode(text); range.insertNode(added); range.setStartAfter(added); range.collapse(true); current.removeAllRanges(); current.addRange(range); change();
  };
  return <div style={{ position: 'relative', minHeight: 90, maxHeight: 210 * scale, marginTop: 36, marginBottom: 12, overflowY: 'auto' }}>
    <style>{'[data-capture-gutter]::before{content:attr(data-capture-gutter);display:inline-block;width:22px;color:#6E737B;font-family:GeistMono;font-size:17px;user-select:none;pointer-events:none}'}</style>
    {!value && <div aria-hidden style={{ position: 'absolute', pointerEvents: 'none', color: colors.quiet, fontFamily: fonts.semibold, fontSize: 26 * scale, lineHeight: '1.3' }}>what just hit you?</div>}
    <div ref={editor} role="textbox" aria-label="what just hit you?" aria-multiline="true" aria-description={raw ? 'return adds a brief' : 'return adds a note'} contentEditable={editable} suppressContentEditableWarning onSelect={readSelection} onKeyUp={readSelection} onMouseUp={readSelection} onKeyDown={event => { if (event.key === 'Enter' && !event.nativeEvent.isComposing) { event.preventDefault(); insert('\n'); } }} onCompositionStart={() => { composing.current = true; }} onCompositionEnd={() => { composing.current = false; change(); }} onInput={() => { if (!composing.current) change(); }} onPaste={event => { event.preventDefault(); const text = event.clipboardData.getData('text/plain'); insert(text); if (!raw && text.split('\n').filter(Boolean).length > 1) onPasteLines?.((editor.current?.textContent ?? '').split('\n').filter(line => line.trim()).length); }} style={{ minHeight: 90, outline: 'none', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', caretColor: colors.live, fontFamily: fonts.medium, fontSize: 24 * scale, color: colors.text, lineHeight: '1.3' }} />
  </div>;
}
