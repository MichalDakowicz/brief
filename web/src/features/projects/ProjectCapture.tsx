import { useLayoutEffect, useRef, useState } from 'react';
import { useDraft } from '../../lib/useDraft';
import { useStore } from '../../data/Store';
import { Capture } from '../capture/Capture';
import { PrototypeIcon } from '../../ui/PrototypeIcon';
export function ProjectCapture({ id, name }: { id: string; name: string }) {
  const store = useStore(),
    [draft] = useDraft<{ text?: string }>('brief-web:' + store.userId + ':draft:' + id, {}),
    [expanded, setExpanded] = useState(!!draft.text),
    root = useRef<HTMLDivElement>(null),
    focusRequested = useRef(false);
  useLayoutEffect(() => {
    if (!expanded || !focusRequested.current) return;
    const field = root.current?.querySelector<HTMLElement>('[data-capture]');
    if (!field) return;
    focusRequested.current = false;
    field.focus();
    const range = document.createRange();
    range.selectNodeContents(field);
    range.collapse(false);
    const selection = getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
  }, [expanded]);
  return (
    <div ref={root} style={{ display: 'contents' }}>
      {expanded ? (
        <Capture projectId={id} compact onDone={() => setExpanded(false)} />
      ) : (
        <button
          className="project-capture-prompt"
          onClick={() => {
            focusRequested.current = true;
            setExpanded(true);
          }}
          aria-label={'drop into ' + name}
        >
          <span className="prompt-mark">›</span>
          <span>drop into {name}…</span>
          <span className="prompt-drop">
            <PrototypeIcon name="dump" size={16} />
            drop
          </span>
        </button>
      )}
    </div>
  );
}
