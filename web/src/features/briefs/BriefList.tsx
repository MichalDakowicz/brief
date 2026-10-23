import { useRef, useState } from 'react';
import type { Brief } from '@brief/core';
import { BriefRow } from './BriefRow';
import { useBriefActions } from './useBriefActions';
import { useStore } from '../../data/Store';
import { useUI } from '../../ui/UI';
import { orderBefore, orderStep } from '../../lib/order';
import { Button } from '../../ui/Button';
export function BriefList({
  briefs,
  file = false,
  label = 'briefs',
  recent = false,
  reorder = false,
}: {
  briefs: Brief[];
  file?: boolean;
  label?: string;
  recent?: boolean;
  reorder?: boolean;
}) {
  const [picked, setPicked] = useState<string[]>([]),
    anchor = useRef(0),
    actions = useBriefActions(),
    store = useStore(),
    ui = useUI(),
    selected = briefs.filter((b) => picked.includes(b.id));
  return (
    <>
      <div
        role="listbox"
        aria-multiselectable="true"
        aria-label={label}
        className="brief-list"
        onKeyDown={(e) => {
          if (e.key === 'Escape') setPicked([]);
          if (reorder && e.altKey && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
            e.preventDefault();
            const id = (document.activeElement as HTMLElement)
              ?.closest('[data-brief-id]')
              ?.getAttribute('data-brief-id');
            if (id)
              void store
                .transact(
                  orderStep(briefs, id, e.key === 'ArrowDown' ? 1 : -1).map((row) => ({
                    table: 'briefs',
                    verb: 'update',
                    row,
                  })),
                )
                .catch(ui.report);
            return;
          }
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            const rows = [...e.currentTarget.querySelectorAll<HTMLElement>('[role="option"]')],
              index = rows.indexOf(document.activeElement as HTMLElement);
            rows[Math.max(0, Math.min(rows.length - 1, index + (e.key === 'ArrowDown' ? 1 : -1)))]?.focus();
          }
        }}
      >
        {briefs.map((brief, i) => (
          <BriefRow
            key={brief.id}
            brief={brief}
            file={file}
            recent={recent}
            picked={picked.includes(brief.id)}
            dragIds={picked.includes(brief.id) ? selected.map((b) => b.id) : [brief.id]}
            onReorder={
              reorder
                ? (ids) =>
                    void store
                      .transact(
                        orderBefore(briefs, ids, brief.id).map((row) => ({ table: 'briefs', verb: 'update', row })),
                      )
                      .catch(ui.report)
                : undefined
            }
            onPick={(e) => {
              if (e.shiftKey)
                setPicked([
                  ...new Set([
                    ...picked,
                    ...briefs.slice(Math.min(anchor.current, i), Math.max(anchor.current, i) + 1).map((b) => b.id),
                  ]),
                ]);
              else {
                anchor.current = i;
                setPicked((old) => (old.includes(brief.id) ? old.filter((id) => id !== brief.id) : [...old, brief.id]));
              }
            }}
          />
        ))}
      </div>
      {selected.length > 0 && (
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
          <Button icon="close" onClick={() => setPicked([])} aria-label="clear pick" />
        </div>
      )}
    </>
  );
}
