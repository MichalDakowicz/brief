import { useLayoutEffect, useRef, useState } from 'react';
import { useStore } from '../../data/Store';
import { useUI } from '../../ui/UI';
import { useDraft } from '../../lib/useDraft';
import { PrototypeIcon } from '../../ui/PrototypeIcon';
import { currentBrief, linePlan } from './threadPlan';
import { pictureNotes } from './pictureNotes';

export function LineComposer({ id }: { id: string }) {
  const store = useStore(),
    ui = useUI(),
    latest = useRef(store),
    [line, setLine] = useDraft('brief-web:' + store.userId + ':line:' + id, ''),
    [open, setOpen] = useState(false),
    [busy, setBusy] = useState(false),
    [drag, setDrag] = useState(false),
    saving = useRef(false),
    entry = useRef<HTMLTextAreaElement>(null),
    picker = useRef<HTMLInputElement>(null),
    trigger = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    latest.current = store;
  }, [store]);
  useLayoutEffect(() => {
    if (!entry.current) return;
    entry.current.style.height = 'auto';
    entry.current.style.height = Math.min(180, entry.current.scrollHeight) + 'px';
  }, [line, open]);
  const append = async (files: File[] = []) => {
    if (saving.current || (!line.trim() && !files.length)) return;
    saving.current = true;
    setBusy(true);
    try {
      const live = latest.current;
      currentBrief(live.data, id);
      if (files.length) {
        const { notes, changes } = pictureNotes(
          live.data,
          id,
          files,
          line,
          () => crypto.randomUUID(),
          new Date().toISOString(),
        );
        await live.saveWithFiles(changes, notes);
        ui.toast('picture added to your lines');
      } else {
        await live.transact(linePlan(live.data, id, line, crypto.randomUUID(), new Date().toISOString()));
      }
      setLine('');
      setOpen(true);
      requestAnimationFrame(() => entry.current?.focus());
    } catch (error) {
      ui.report(error);
    } finally {
      saving.current = false;
      setBusy(false);
    }
  };
  return (
    <div
      className={'line-composer' + (drag ? ' dragging' : '')}
      onDragOver={(event) => {
        if (![...event.dataTransfer.types].includes('Files')) return;
        event.preventDefault();
        event.stopPropagation();
        setDrag(true);
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDrag(false);
      }}
      onDrop={(event) => {
        if (![...event.dataTransfer.types].includes('Files')) return;
        event.preventDefault();
        event.stopPropagation();
        setDrag(false);
        void append([...event.dataTransfer.files]);
      }}
    >
      {!open && !line ? (
        <button ref={trigger} className="line-start" data-line-start onClick={() => setOpen(true)}>
          add a line…{' '}
          <span>
            <PrototypeIcon source="brief" name="image" size={16} />
          </span>
        </button>
      ) : (
        <>
          <div className="line-field">
            <textarea
              ref={entry}
              autoFocus
              aria-label="add a line"
              placeholder="add a line…"
              rows={1}
              value={line}
              disabled={busy}
              onChange={(event) => setLine(event.target.value)}
              onPaste={(event) => {
                const files = [...event.clipboardData.files].filter((file) => file.type.startsWith('image/'));
                if (files.length) {
                  event.preventDefault();
                  void append(files);
                }
              }}
              onKeyDown={(event) => {
                if (event.key === 'Escape') {
                  event.preventDefault();
                  setOpen(false);
                  if (!line) requestAnimationFrame(() => trigger.current?.focus());
                  else entry.current?.blur();
                }
                if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  void append();
                }
              }}
            />
            <button disabled={busy} aria-label="add picture note" onClick={() => picker.current?.click()}>
              <PrototypeIcon source="brief" name="image" size={16} />
            </button>
            {line.trim() && (
              <button disabled={busy} aria-label="append line" onClick={() => void append()}>
                <PrototypeIcon source="brief" name="arrow" size={16} />
              </button>
            )}
          </div>
          <p className="thread-hint">enter adds it · paste or drop a picture note · esc leaves the field</p>
        </>
      )}
      <input
        ref={picker}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(event) => {
          const files = [...(event.target.files ?? [])];
          event.target.value = '';
          void append(files);
        }}
      />
      {drag && <p className="thread-hint">drop a picture into your lines</p>}
    </div>
  );
}
