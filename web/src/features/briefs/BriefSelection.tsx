import { createContext, useContext, useRef, useState, type ReactNode } from 'react';
import type { Brief } from '@brief/core';
import { useBriefActions } from './useBriefActions';
import { Button } from '../../ui/Button';
import { PrototypeIcon } from '../../ui/PrototypeIcon';
import { useInboxActions } from './useInboxActions';
type Selection = {
  briefs: Brief[];
  picked: string[];
  selected: Brief[];
  setPicked: (ids: string[]) => void;
  pick: (id: string, range: boolean) => void;
  focused: string | null;
  setFocused: (id: string | null) => void;
};
const Context = createContext<Selection | null>(null);
export const useBriefSelection = () => useContext(Context);
export function BriefSelection({
  briefs,
  children,
  inbox = false,
}: {
  briefs: Brief[];
  children: ReactNode;
  inbox?: boolean;
}) {
  const [picked, setPicked] = useState<string[]>([]),
    [focused, setFocused] = useState<string | null>(null),
    anchor = useRef<string | null>(null),
    actions = useBriefActions();
  const selected = briefs.filter((b) => picked.includes(b.id));
  const pick = (id: string, range: boolean) => {
    const at = briefs.findIndex((b) => b.id === id),
      from = briefs.findIndex((b) => b.id === anchor.current);
    if (range && from >= 0 && at >= 0)
      setPicked((old) => [
        ...new Set([...old, ...briefs.slice(Math.min(from, at), Math.max(from, at) + 1).map((b) => b.id)]),
      ]);
    else {
      anchor.current = id;
      setPicked((old) => (old.includes(id) ? old.filter((value) => value !== id) : [...old, id]));
    }
  };
  return (
    <Context.Provider value={{ briefs, picked, selected, setPicked, pick, focused, setFocused }}>
      {children}
      {selected.length > 0 &&
        (inbox ? (
          <InboxSelection selected={selected} clear={() => setPicked([])} />
        ) : (
          <SelectionBar selected={selected} clear={() => setPicked([])} actions={actions} />
        ))}
    </Context.Provider>
  );
}
function InboxSelection({ selected, clear }: { selected: Brief[]; clear: () => void }) {
  const actions = useInboxActions();
  return (
    <div className="selection-bar inbox-selection" role="toolbar" aria-label="picked inbox briefs">
      <button aria-label="let go" onClick={clear}>
        ×
      </button>
      <span>{selected.length}</span>
      <span className="spacer" />
      <button onClick={() => actions.file(selected)}>file</button>
      <button className="danger" aria-label="drop picked" onClick={() => void actions.drop(selected)}>
        drop
      </button>
    </div>
  );
}
export function SelectionBar({
  selected,
  clear,
  actions,
  recent = false,
}: {
  selected: Brief[];
  clear: () => void;
  actions: ReturnType<typeof useBriefActions>;
  recent?: boolean;
}) {
  if (recent)
    return (
      <div className="selection-bar recent-selection" role="toolbar" aria-label={selected.length + ' picked'}>
        <button onClick={clear} aria-label="let go">
          <PrototypeIcon source="capture" name="x" size={14} />
          {selected.length}
        </button>
        <span className="spacer" />
        <button className="recent-send" aria-label="send picked to agent" onClick={() => actions.send(selected)}>
          <PrototypeIcon source="capture" name="desk" size={18} />
        </button>
        <button aria-label="copy picked as a prompt" onClick={() => void actions.copyPrompt(selected)}>
          <PrototypeIcon source="capture" name="copyi" size={18} />
        </button>
        <button className="danger" aria-label="drop picked" onClick={() => void actions.drop(selected)}>
          <PrototypeIcon source="capture" name="bin" size={18} />
        </button>
      </div>
    );
  return (
    <div className="selection-bar" role="toolbar" aria-label={selected.length + ' picked'}>
      <span className="mono">{selected.length} picked</span>
      <Button icon="send" onClick={() => actions.send(selected)}>
        send
      </Button>
      <Button onClick={() => actions.file(selected)}>file</Button>
      <Button onClick={() => actions.setState(selected)}>state</Button>
      <Button icon="more" onClick={() => actions.menu(selected)}>
        more
      </Button>
      <Button icon="close" onClick={clear} aria-label="clear pick" />
    </div>
  );
}
