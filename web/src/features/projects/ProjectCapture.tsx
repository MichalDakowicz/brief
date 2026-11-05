import { useLayoutEffect, useRef, useState } from 'react';
import { ProjectCapturePrompt } from '@brief/ui';
import { useDraft } from '../../lib/useDraft';
import { useStore } from '../../data/Store';
import { Capture } from '../capture/Capture';
import { PrototypeIcon } from '../../ui/PrototypeIcon';
export function ProjectCapture({ id, name }: { id: string; name: string }) {
  const store = useStore(),
    [draft] = useDraft<{ text?: string }>('brief-web:' + store.userId + ':draft:' + id, {}),
    [expanded, setExpanded] = useState(!!draft.text),
    root = useRef<HTMLDivElement>(null),
    focusRequested = useRef(false),
    restoreFocus = useRef(false);
  useLayoutEffect(() => {
    if (!expanded && restoreFocus.current) {
      restoreFocus.current = false;
      root.current?.querySelector<HTMLButtonElement>('.project-capture-prompt')?.focus({ preventScroll: true });
      return;
    }
    if (!expanded || !focusRequested.current) return;
    const field = root.current?.querySelector<HTMLElement>('[data-capture]');
    if (!field) return;
    focusRequested.current = false;
    field.focus({ preventScroll: true });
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
        <Capture projectId={id} compact onDone={() => {
          restoreFocus.current = root.current?.contains(document.activeElement) ?? false;
          setExpanded(false);
        }} />
      ) : (
        <ProjectCaptureButton
          name={name}
          onPress={() => {
            focusRequested.current = true;
            setExpanded(true);
          }}
        />
      )}
    </div>
  );
}

export function ProjectCaptureButton({ name, onPress }: { name: string; onPress: () => void }) {
  return <ProjectCapturePrompt name={name} onPress={onPress} render={({ label, accessibleLabel, onPress: press }) => (
    <button className="project-capture-prompt" onClick={press} aria-label={accessibleLabel}>
      <span className="prompt-mark">›</span>
      <span>{label}</span>
      <span className="prompt-drop"><PrototypeIcon name="dump" size={16} />drop</span>
    </button>
  )} />;
}
