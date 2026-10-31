import { kinds } from '@brief/core';
import { Icon, KindGlyph } from '../../ui/Icon';
import type { useCapture } from './useCapture';
import { useState } from 'react';
import { useNavigation } from '../../navigation/Navigation';
import { filingKeys } from './filingKeys';
import { ChipGroup } from './ChipGroup';
import { NameDialog } from '../projects/NameDialog';
export function CaptureFiling({ capture }: { capture: ReturnType<typeof useCapture> }) {
  const { shelves, draft, store, ui, kind, update } = capture;
  const nav = useNavigation(),
    [query, setQuery] = useState(''),
    [finding, setFinding] = useState(false),
    [direction, setDirection] = useState(0);
  const projects = store.data.projects.filter(
    (p) => (finding || shelves.all || p.shelf_id === shelves.id) && p.name.toLowerCase().includes(query.toLowerCase()),
  );
  const step = (value: number) => {
    setDirection(value);
    setQuery('');
    shelves.step(value);
  };
  const shelfMenu = () =>
    ui.menu('file to shelf', [
      {
        label: 'every shelf',
        checked: shelves.all,
        detail: String(store.data.projects.length),
        action: () => {
          shelves.pick('__every_shelf__');
          setQuery('');
        },
      },
      ...store.data.shelves.map((s, index) => ({
        label: s.name,
        checked: s.id === shelves.id && !shelves.all,
        separatorBefore: index === 0,
        action: () => {
          shelves.pick(s.id);
          setQuery('');
        },
      })),
      { label: 'find a project', action: () => setFinding(true) },
      ...store.data.shelves.map((s, index) => ({
        label: 'rename ' + s.name,
        icon: 'edit' as const,
        separatorBefore: index === 0,
        action: () =>
          ui.dialog({
            title: 'rename shelf',
            body: (
              <NameDialog initial={s.name} save={(name) => store.mutate('shelves', 'update', { id: s.id, name })} />
            ),
          }),
      })),
      {
        label: 'new shelf',
        icon: 'plus',
        action: () =>
          ui.dialog({
            title: 'new shelf',
            body: (
              <NameDialog
                save={(name) =>
                  store.mutate('shelves', 'upsert', {
                    id: crypto.randomUUID(),
                    name,
                    position: Math.max(-1, ...store.data.shelves.map((s) => s.position)) + 1,
                  })
                }
              />
            ),
          }),
      },
      { label: 'open shelves', action: () => nav.open('/projects', 'projects') },
    ]);
  return (
    <>
      <div className="filing-block">
        <div className="row spread section-label">
          <span>file it {draft.projects.length > 1 && <b className="count live">{draft.projects.length}</b>}</span>
          <div className="capture-shelf-controls">
            <button
              className="shelf-step"
              aria-label="previous shelf"
              onClick={() => {
                step(-1);
              }}
            >
              <Icon name="previous" size={14} />
            </button>
            <button className="text-button" aria-label={'choose shelf, ' + shelves.name} onClick={shelfMenu}>
              {shelves.name}
              <Icon name="down" size={12} />
            </button>
            <button
              className="shelf-step"
              aria-label="next shelf"
              onClick={() => {
                step(1);
              }}
            >
              <Icon name="next" size={14} />
            </button>
          </div>
        </div>
        {finding && (
          <input
            className="filing-find"
            autoFocus
            aria-label="find a project to file into"
            placeholder="find a project…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.preventDefault();
                setQuery('');
                setFinding(false);
                const root = e.currentTarget.closest('.dump-layout');
                requestAnimationFrame(() =>
                  root?.querySelector<HTMLElement>('[aria-label="file it"] [tabindex="0"]')?.focus(),
                );
              }
            }}
          />
        )}
        <ChipGroup
          key={shelves.id ?? 'all'}
          className={'chips capture-project-chips ' + (direction ? 'stepping' : '')}
          style={{ '--step': direction > 0 ? '20px' : '-20px' } as React.CSSProperties}
          role="group"
          aria-label="file it"
          onKeyDown={(e) => filingKeys(e, step, () => void capture.submit())}
        >
          <button
            className={'chip to-brief ' + (!draft.projects.length ? 'picked' : '')}
            aria-pressed={!draft.projects.length}
            tabIndex={0}
            onClick={() => update({ projects: [] })}
          >
            to brief
          </button>
          {projects
            .sort((a, b) => Number(b.pinned) - Number(a.pinned) || a.position - b.position)
            .map((p) => (
              <button
                key={p.id}
                className={'chip ' + (draft.projects.includes(p.id) ? 'picked' : '')}
                aria-pressed={draft.projects.includes(p.id)}
                tabIndex={-1}
                onClick={(e) =>
                  update({
                    projects:
                      e.ctrlKey || e.metaKey || e.shiftKey
                        ? draft.projects.includes(p.id)
                          ? draft.projects.filter((id) => id !== p.id)
                          : [...draft.projects, p.id]
                        : draft.projects.length === 1 && draft.projects[0] === p.id
                          ? []
                          : [p.id],
                  })
                }
              >
                <i className="project-color" style={{ background: p.color }} />
                {p.name}
                {(shelves.all || finding) && (
                  <small className="quiet">{store.data.shelves.find((s) => s.id === p.shelf_id)?.name}</small>
                )}
              </button>
            ))}
        </ChipGroup>
        {!projects.length && (
          <p className="filing-empty">{query ? 'no matching projects' : 'no projects on this shelf'}</p>
        )}
      </div>
      <div className="filing-block">
        <div className="section-label">kind it</div>
        <ChipGroup
          className="chips"
          role="group"
          aria-label="kind it"
          onKeyDown={(e) => filingKeys(e, step, () => void capture.submit())}
        >
          {kinds.map((k, index) => (
            <button
              key={k}
              className={'chip ' + (kind === k && (draft.kind !== null || draft.text.trim()) ? 'picked' : '')}
              aria-pressed={kind === k && !!(draft.kind !== null || draft.text.trim())}
              tabIndex={index === 0 ? 0 : -1}
              onClick={() => update({ kind: draft.kind === k ? null : k })}
            >
              <KindGlyph kind={k} />
              {k}
              {kind === k && draft.kind === null && draft.text.trim() && <span className="guessed">guessed</span>}
            </button>
          ))}
        </ChipGroup>
      </div>
      <button className="mode-toggle mono muted" aria-pressed={draft.raw} onClick={() => update({ raw: !draft.raw })}>
        {draft.raw ? 'raw list · one brief per line' : 'one thought'} <Icon name="down" size={12} />
      </button>
    </>
  );
}
