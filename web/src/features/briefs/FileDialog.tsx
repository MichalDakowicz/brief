import { useId, useRef, useState } from 'react';
import type { Brief } from '@brief/core';
import { useStore } from '../../data/Store';
import { useUI } from '../../ui/UI';
import { useDraft } from '../../lib/useDraft';
import { planCurrentFiling } from './filingPlan';

export function FileDialog({ briefs }: { briefs: Brief[] }) {
  const store = useStore(),
    ui = useUI(),
    listId = useId(),
    input = useRef<HTMLInputElement>(null);
  const [shelf, setShelf] = useDraft('brief-web:' + store.userId + ':filing-shelf', store.data.shelves[0]?.id ?? '');
  const [query, setQuery] = useState(''),
    [index, setIndex] = useState(0),
    [picked, setPicked] = useState<string[]>([]);
  const [asking, setAsking] = useState(false),
    [creating, setCreating] = useState(false),
    [busy, setBusy] = useState(false);
  const sending = useRef(false);
  const shelfId =
    store.data.shelves.some((s) => s.id === shelf) || shelf === '*' ? shelf : (store.data.shelves[0]?.id ?? '');
  const shelves = store.data.shelves.slice().sort((a, b) => a.position - b.position);
  const matches = store.data.projects
    .filter(
      (p) => (shelfId === '*' || p.shelf_id === shelfId) && p.name.toLowerCase().includes(query.trim().toLowerCase()),
    )
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || a.position - b.position);
  const at = Math.min(index, Math.max(0, matches.length - 1));
  const make = (creating || !matches.length) && !!query.trim();
  const submit = async (targets: string[], create = false) => {
    if (sending.current) return;
    sending.current = true;
    setBusy(true);
    try {
      const plan = planCurrentFiling(
        store.data,
        briefs.map((b) => b.id),
        targets,
        () => crypto.randomUUID(),
        create ? { name: query, shelfId: shelfId === '*' ? (shelves[0]?.id ?? '') : shelfId } : undefined,
      );
      await store.transact(plan.changes);
      ui.close();
      ui.toast(create ? 'project made · filed' : 'filed', () => void store.transact(plan.undo).catch(ui.report));
    } catch (error) {
      ui.report(error);
    } finally {
      sending.current = false;
      setBusy(false);
    }
  };
  const choose = () => {
    if (busy) return;
    if (make) {
      if (!asking) setAsking(true);
      else void submit([], true);
    } else if (matches[at]) void submit([matches[at].id]);
  };
  return (
    <div
      className="file-dialog prototype-filing"
      data-escape-step={asking || undefined}
      data-dialog-busy={busy || undefined}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && asking) {
          e.preventDefault();
          e.stopPropagation();
          setAsking(false);
          input.current?.focus();
        }
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && picked.length) {
          e.preventDefault();
          void submit(picked);
        }
      }}
    >
      <input
        ref={input}
        autoFocus
        role="combobox"
        aria-label="find a project"
        aria-expanded="true"
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={make ? listId + '-make' : !creating && matches[at] ? listId + '-' + at : undefined}
        placeholder={creating ? 'new project name' : 'a project, or type to find one'}
        value={query}
        disabled={busy}
        onChange={(e) => {
          setQuery(e.target.value);
          setIndex(0);
          setAsking(false);
        }}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing) return;
          if (e.key === 'Escape' && asking) {
            e.preventDefault();
            e.stopPropagation();
            setAsking(false);
          }
          if (e.key === 'Enter' && !e.ctrlKey && !e.metaKey) {
            e.preventDefault();
            choose();
          }
          if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(e.key)) {
            e.preventDefault();
            setAsking(false);
            setIndex(
              e.key === 'Home'
                ? 0
                : e.key === 'End'
                  ? matches.length - 1
                  : (at + (['ArrowRight', 'ArrowDown'].includes(e.key) ? 1 : -1) + matches.length) %
                    (matches.length || 1),
            );
          }
        }}
      />
      <div className="filing-label">
        <span aria-live="polite">
          file {briefs.length > 1 ? briefs.length + ' ' : ''}to
          {query.trim() ? ' · ' + (matches.length ? matches.length + ' found' : 'nothing found') : ''}
        </span>
        <select
          aria-label="filing shelf"
          value={shelfId}
          disabled={busy}
          onChange={(e) => {
            setShelf(e.target.value);
            setIndex(0);
            setAsking(false);
            input.current?.focus();
          }}
        >
          {!shelves.length && <option value="">apps</option>}
          {shelves.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
          <option value="*">every shelf</option>
        </select>
      </div>
      <div
        className="filing-chips"
        id={listId}
        role="listbox"
        aria-label="matching projects"
        aria-multiselectable="true"
      >
        {!creating &&
          matches.map((project, i) => (
            <button
              key={project.id}
              id={listId + '-' + i}
              role="option"
              aria-selected={picked.includes(project.id)}
              disabled={busy}
              className={'chip ' + (i === at ? 'active' : '')}
              onMouseEnter={() => setIndex(i)}
              onClick={(e) => {
                if (e.ctrlKey || e.metaKey || e.shiftKey)
                  setPicked((old) =>
                    old.includes(project.id) ? old.filter((id) => id !== project.id) : [...old, project.id],
                  );
                else void submit([project.id]);
              }}
            >
              <i style={{ background: project.color }} />
              {project.name}
            </button>
          ))}
        {make && (
          <button
            id={listId + '-make'}
            role="option"
            aria-selected={asking}
            className="make-filing-project"
            disabled={busy}
            onClick={choose}
          >
            {asking
              ? 'make ' + query.trim() + ' and file it?'
              : 'make ' +
                query.trim() +
                ' on ' +
                (shelves.find((s) => s.id === shelfId)?.name ?? shelves[0]?.name ?? 'apps')}
          </button>
        )}
      </div>
      {!query.trim() && (
        <button
          className="new-filing-project"
          disabled={busy}
          onClick={() => {
            setCreating(!creating);
            input.current?.focus();
          }}
        >
          + new project
        </button>
      )}
      {!matches.length && !query.trim() && <p className="mono muted filing-empty">no projects on this shelf</p>}
      {picked.length > 0 && (
        <button className="file-picked" disabled={busy} onClick={() => void submit(picked)}>
          file to {picked.length} {picked.length === 1 ? 'project' : 'projects'} · ctrl enter
        </button>
      )}
      <div className="filing-footer">
        <span>{asking ? 'enter again makes it · esc backs out' : '← → move · enter files · ctrl click picks'}</span>
        <button disabled={busy} onClick={() => void submit([])}>
          to brief
        </button>
      </div>
    </div>
  );
}
