import { useRef, useState } from 'react';
import type { Brief } from '@brief/core';
import { BriefRow } from './BriefRow';
import { useBriefActions } from './useBriefActions';
import { useStore } from '../../data/Store';
import { useUI } from '../../ui/UI';
import { orderBefore, orderStep } from '../../lib/order';
import { SelectionBar, useBriefSelection } from './BriefSelection';
import { briefCopyText } from './briefCopyText';
export function BriefList({
  briefs,
  file = false,
  label = 'briefs',
  recent = false,
  reorder = false,
  projectContext = false,
  onReorder,
  showState = false,
  inbox = false,
  menu,
  onFile,
}: {
  briefs: Brief[];
  file?: boolean;
  label?: string;
  recent?: boolean;
  reorder?: boolean;
  projectContext?: boolean;
  onReorder?: (ids: string[], before: string | null) => void;
  showState?: boolean;
  inbox?: boolean;
  menu?: (briefs: Brief[], point?: { x: number; y: number }) => void;
  onFile?: (briefs: Brief[]) => void;
}) {
  const [localPicked, setLocalPicked] = useState<string[]>([]),
    scope = useBriefSelection(),
    picked = scope?.picked ?? localPicked,
    setPicked = scope?.setPicked ?? setLocalPicked,
    anchor = useRef(0),
    [localFocus, setLocalFocus] = useState<string | null>(null),
    focused = scope?.focused ?? localFocus,
    setFocused = scope?.setFocused ?? setLocalFocus,
    actions = useBriefActions(),
    store = useStore(),
    ui = useUI(),
    selected = scope?.selected ?? briefs.filter((b) => picked.includes(b.id));
  return (
    <>
      <div
        role="listbox"
        aria-multiselectable="true"
        aria-label={label}
        className="brief-list"
        onCopy={(event) => {
          if (
            (!recent && !projectContext && !inbox) ||
            (event.target as HTMLElement).closest('input,textarea,[contenteditable]')
          )
            return;
          const id = (event.target as HTMLElement).closest<HTMLElement>('[data-brief-id]')?.dataset.briefId;
          const targets = selected.length ? selected : briefs.filter((brief) => brief.id === id);
          if (!targets.length) return;
          event.preventDefault();
          event.clipboardData.setData('text/plain', briefCopyText(targets, store.data));
          ui.toast('copied');
        }}
        onFocusCapture={(e) => {
          const row = (e.target as HTMLElement).closest<HTMLElement>('[data-brief-id]');
          if (row) setFocused(row.dataset.briefId ?? null);
        }}
        onKeyDown={(e) => {
          if (e.target instanceof HTMLElement && e.target.closest('input,textarea,[contenteditable]')) return;
          if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a') {
            e.preventDefault();
            setPicked((scope?.briefs ?? briefs).map((b) => b.id));
            return;
          }
          if (e.key === 'Escape') {
            e.preventDefault();
            if (picked.length) setPicked([]);
            else e.currentTarget.closest('.dump-layout')?.querySelector<HTMLElement>('[data-capture]')?.focus();
          }
          if ((recent || projectContext || inbox) && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c') {
            e.preventDefault();
            const current = (e.target as HTMLElement).closest<HTMLElement>('[data-brief-id]')?.dataset.briefId;
            void actions
              .copy(selected.length ? selected : briefs.filter((brief) => brief.id === current))
              .catch(ui.report);
          }
          if (reorder && e.altKey && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
            e.preventDefault();
            const id = (document.activeElement as HTMLElement)
              ?.closest('[data-brief-id]')
              ?.getAttribute('data-brief-id');
            if (id && onReorder) {
              const index = briefs.findIndex((b) => b.id === id),
                delta = e.key === 'ArrowDown' ? 1 : -1;
              if (index + delta >= 0 && index + delta < briefs.length)
                onReorder([id], delta < 0 ? briefs[index - 1].id : (briefs[index + 2]?.id ?? null));
            } else if (id)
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
          if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) {
            e.preventDefault();
            const root = inbox
              ? (e.currentTarget.closest('.inbox-list') ?? e.currentTarget)
              : projectContext
                ? (e.currentTarget.closest('.project-groups') ?? e.currentTarget)
                : e.currentTarget;
            const rows = [...root.querySelectorAll<HTMLElement>('[role="option"]')],
              current = (e.target as HTMLElement).closest<HTMLElement>('[role="option"]'),
              index = rows.indexOf(current!),
              next =
                e.key === 'Home'
                  ? 0
                  : e.key === 'End'
                    ? rows.length - 1
                    : (index + (e.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length;
            if (e.shiftKey && scope && current) {
              if (!picked.length) scope.pick(current.dataset.briefId!, false);
              if (rows[next]) scope.pick(rows[next].dataset.briefId!, true);
            } else if (e.shiftKey && !scope) {
              if (!picked.length) anchor.current = Math.max(index, 0);
              setPicked([
                ...new Set([
                  ...picked,
                  ...briefs
                    .slice(Math.min(anchor.current, next), Math.max(anchor.current, next) + 1)
                    .map((brief) => brief.id),
                ]),
              ]);
            }
            rows[next]?.focus();
          }
        }}
      >
        {briefs.map((brief, i) => (
          <BriefRow
            key={brief.id}
            brief={brief}
            projectContext={projectContext}
            showState={showState}
            inbox={inbox}
            onFile={onFile}
            file={file}
            recent={recent}
            picked={picked.includes(brief.id)}
            tabIndex={
              recent || projectContext || inbox
                ? brief.id ===
                  ((scope?.briefs ?? briefs).some((item) => item.id === focused)
                    ? focused
                    : (scope?.briefs ?? briefs)[0]?.id)
                  ? 0
                  : -1
                : 0
            }
            actionBriefs={picked.includes(brief.id) ? selected : [brief]}
            dragIds={picked.includes(brief.id) ? selected.map((b) => b.id) : [brief.id]}
            onReorder={
              reorder
                ? (ids) => {
                    if (onReorder) {
                      onReorder(ids, brief.id);
                      return;
                    }
                    void store
                      .transact(
                        orderBefore(briefs, ids, brief.id).map((row) => ({ table: 'briefs', verb: 'update', row })),
                      )
                      .catch(ui.report);
                  }
                : undefined
            }
            onPick={(e) => {
              if (scope) {
                scope.pick(brief.id, e.shiftKey);
                return;
              }
              if (e.shiftKey)
                setPicked([
                  ...new Set([
                    ...picked,
                    ...briefs.slice(Math.min(anchor.current, i), Math.max(anchor.current, i) + 1).map((b) => b.id),
                  ]),
                ]);
              else {
                anchor.current = i;
                setLocalPicked((old) =>
                  old.includes(brief.id) ? old.filter((id) => id !== brief.id) : [...old, brief.id],
                );
              }
            }}
            onMenu={(point) => {
              const showMenu = menu ?? actions.menu;
              if (picked.includes(brief.id)) showMenu(selected, point);
              else {
                setPicked([]);
                showMenu([brief], point);
              }
            }}
          />
        ))}
      </div>
      {!scope && selected.length > 0 && (
        <SelectionBar selected={selected} clear={() => setPicked([])} actions={actions} recent={recent} />
      )}
    </>
  );
}
