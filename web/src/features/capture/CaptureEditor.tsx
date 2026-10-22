import { readEditorText } from './editorText';
import { useLayoutEffect, useRef, useState, type ClipboardEvent, type KeyboardEvent, type RefObject } from 'react';
import { useUI } from '../../ui/UI';
type Props = {
  value: string;
  placeholder: string;
  inputRef: RefObject<HTMLElement | null>;
  onText: (text: string) => void;
  onKey: (event: KeyboardEvent<HTMLElement>) => void;
  onPaste: (event: ClipboardEvent) => void;
  autoFocus: boolean;
};
export function CaptureEditor({ value, placeholder, inputRef, onText, onKey, onPaste, autoFocus }: Props) {
  const element = useRef<HTMLDivElement>(null),
    ui = useUI(),
    [selected, setSelected] = useState(false);
  const read = () => {
    const node = element.current;
    if (!node) return '';
    return readEditorText(node);
  };
  useLayoutEffect(() => {
    const node = element.current;
    if (!node) return;
    inputRef.current = node;
    if (read() !== value) {
      node.replaceChildren(
        ...value.split('\n').map((text) => {
          const line = document.createElement('div');
          if (text) line.textContent = text;
          else line.append(document.createElement('br'));
          return line;
        }),
      );
      if (document.activeElement === node) {
        const range = document.createRange();
        range.selectNodeContents(node);
        range.collapse(false);
        const selection = getSelection();
        selection?.removeAllRanges();
        selection?.addRange(range);
      }
    }
  }, [value, inputRef]);
  const format = (mark: string) => {
    const selection = getSelection();
    if (selection?.rangeCount && element.current?.contains(selection.anchorNode)) {
      const text = selection.toString();
      document.execCommand('insertText', false, mark + text + mark);
      onText(read());
      setSelected(false);
    }
  };
  return (
    <div className="capture-editor-wrap">
      <div
        ref={(node) => {
          element.current = node;
          inputRef.current = node;
          if (node && autoFocus)
            requestAnimationFrame(() => {
              if (document.activeElement === document.body) node.focus();
            });
        }}
        data-capture
        className="capture-editable"
        role="textbox"
        aria-multiline="true"
        aria-label="one thought, with notes"
        aria-describedby="capture-hint"
        contentEditable
        suppressContentEditableWarning
        tabIndex={0}
        data-empty={!value}
        data-placeholder={placeholder}
        onInput={() => onText(read())}
        onPaste={(e) => {
          onPaste(e);
          if (!e.defaultPrevented && !e.clipboardData.files.length) {
            e.preventDefault();
            document.execCommand('insertText', false, e.clipboardData.getData('text/plain'));
            onText(read());
          }
        }}
        onKeyDown={(e) => {
          if ((e.ctrlKey || e.metaKey) && ['b', 'i'].includes(e.key)) {
            e.preventDefault();
            format(e.key === 'b' ? '**' : '*');
            return;
          }
          if (e.key === 'Enter' && e.shiftKey) {
            e.preventDefault();
            document.execCommand('insertParagraph');
            onText(read());
            return;
          }
          onKey(e);
        }}
        onMouseUp={() => setSelected(!!getSelection()?.toString())}
        onKeyUp={() => setSelected(!!getSelection()?.toString())}
      />
      {selected && (
        <div
          className="selection-format"
          role="toolbar"
          aria-label="format selected text"
          onMouseDown={(e) => e.preventDefault()}
        >
          <button onClick={() => format('**')} aria-label="bold">
            <b>B</b>
          </button>
          <button onClick={() => format('*')} aria-label="italic">
            <i>I</i>
          </button>
          <button
            onClick={() =>
              void navigator.clipboard
                .writeText(getSelection()?.toString() ?? '')
                .then(() => ui.toast('copied'))
                .catch(ui.report)
            }
          >
            copy
          </button>
        </div>
      )}
    </div>
  );
}
