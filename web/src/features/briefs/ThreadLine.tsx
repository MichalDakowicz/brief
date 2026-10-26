import { useLayoutEffect, useRef, useState } from 'react';
import type { Attachment, Line } from '@brief/core';
import { useStore } from '../../data/Store';
import { useUI } from '../../ui/UI';
import { Button } from '../../ui/Button';
import { PrototypeIcon } from '../../ui/PrototypeIcon';
import { Highlight } from '../../ui/Highlight';
import { LinePicture } from './LinePicture';
export function ThreadLine({
  line,
  remove,
  highlight = '',
  picture,
  tabIndex = 0,
}: {
  line: Line;
  remove: () => Promise<void>;
  highlight?: string;
  picture?: Attachment;
  tabIndex?: number;
}) {
  const store = useStore(),
    ui = useUI(),
    [editing, setEditing] = useState(false),
    [text, setText] = useState(line.text),
    [busy, setBusy] = useState(false),
    saving = useRef(false),
    root = useRef<HTMLDivElement>(null),
    latest = useRef(store),
    before = useRef(line.text);
  useLayoutEffect(() => {
    latest.current = store;
  }, [store]);
  const edit = () => {
    before.current = line.text;
    setText(line.text);
    setEditing(true);
  };
  const save = async () => {
    if ((!text.trim() && !picture) || saving.current) return;
    saving.current = true;
    setBusy(true);
    try {
      const current = latest.current.data.brief_lines.find((item) => item.id === line.id);
      if (!current || current.source !== 'user') throw new Error('line is no longer editable');
      if (current.text !== before.current) throw new Error('line changed elsewhere · keep your draft');
      await store.mutate('brief_lines', 'update', { id: line.id, text: text.trim() });
      setEditing(false);
      ui.toast('line saved');
      requestAnimationFrame(() => root.current?.focus());
    } catch (error) {
      ui.report(error);
    } finally {
      saving.current = false;
      setBusy(false);
    }
  };
  const menu = (point?: { x: number; y: number }) =>
    ui.menu(
      line.text,
      [
        {
          label: 'copy',
          icon: 'copy',
          action: async () => {
            await navigator.clipboard.writeText(line.text);
            ui.toast('copied');
          },
        },
        ...(line.source === 'user'
          ? [
              { label: 'edit line', icon: 'edit', action: edit },
              { label: 'remove line', icon: 'drop', danger: true, action: remove },
            ]
          : []),
      ],
      point,
    );
  return (
    <div
      className="thread-line"
      data-thread-line={line.id}
      role="listitem"
      ref={root}
      tabIndex={tabIndex}
      onContextMenu={(e) => {
        if ((e.target as HTMLElement).closest('input,textarea,[contenteditable]')) return;
        e.preventDefault();
        menu({ x: e.clientX, y: e.clientY });
      }}
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget) return;
        if (e.key === 'Delete' && line.source === 'user') {
          e.preventDefault();
          e.stopPropagation();
          void remove().catch(ui.report);
          return;
        }
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c') {
          e.preventDefault();
          void navigator.clipboard.writeText(line.text || picture?.name || '').catch(ui.report);
          return;
        }
        if (e.shiftKey && e.key === 'F10') {
          e.preventDefault();
          const box = e.currentTarget.getBoundingClientRect();
          menu({ x: box.left, y: box.bottom + 6 });
        }
        if ((e.key === 'e' || e.key === 'Enter') && line.source === 'user') {
          e.preventDefault();
          edit();
        }
      }}
    >
      <div className="line-body">
        {picture && <LinePicture file={picture} />}
        {editing ? (
          <form
            className="line-editor"
            onSubmit={(e) => {
              e.preventDefault();
              void save();
            }}
          >
            <textarea
              autoFocus
              aria-label="edit line"
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  e.preventDefault();
                  setEditing(false);
                  root.current?.focus();
                }
                if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  void save();
                }
              }}
            />
            <div className="row">
              <Button disabled={busy || (!text.trim() && !picture)} tone="live" onClick={() => void save()}>
                save
              </Button>
              <Button
                disabled={busy}
                onClick={() => {
                  setEditing(false);
                  root.current?.focus();
                }}
              >
                cancel
              </Button>
            </div>
          </form>
        ) : (
          <p>
            <Highlight text={line.text} query={highlight} />
          </p>
        )}
      </div>
      <time className="mono muted">
        {new Date(line.created_at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
      </time>
      {line.source === 'user' && !editing && (
        <span className="line-quick">
          <button aria-label="edit line" onClick={edit}>
            <PrototypeIcon source="brief" name="pen" size={15} />
          </button>
          <button
            aria-label="copy line"
            onClick={() =>
              void navigator.clipboard
                .writeText(line.text)
                .then(() => ui.toast('copied'))
                .catch(ui.report)
            }
          >
            <PrototypeIcon source="brief" name="copyi" size={15} />
          </button>
          <button aria-label="remove line" onClick={() => void remove().catch(ui.report)}>
            <PrototypeIcon source="brief" name="bin" size={15} />
          </button>
        </span>
      )}
    </div>
  );
}
