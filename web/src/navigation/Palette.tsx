import { Fragment, useEffect, useId, useRef, useState } from 'react';
import { useStore } from '../data/Store';
import { useNavigation } from './Navigation';
import { useUI } from '../ui/UI';
import { Icon } from '../ui/Icon';
import { Highlight } from '../ui/Highlight';
import { useDraft } from '../lib/useDraft';
import { search, emptyFilters } from '../features/search/searchRules';
type Pick = { id: string; title: string; path: string; type: string; detail: string; group: string };
export function Palette() {
  const store = useStore(),
    nav = useNavigation(),
    ui = useUI(),
    [query, setQuery] = useState(''),
    [index, setIndex] = useState(0),
    [recent, saveRecent] = useDraft<string[]>('brief-web:' + store.userId + ':palette-recents', []),
    list = useRef<HTMLDivElement>(null),
    listId = useId(),
    pc = store.data.pcs.find((p) => p.id === store.data.user_settings[0]?.selected_pc_id) ?? store.data.pcs[0],
    commandMode = query.trimStart().startsWith('$');
  const hits = search(store.data, query, emptyFilters);
  const found: Pick[] = hits
    .filter((r) => r.type !== 'project')
    .slice(0, 12)
    .map((r) => ({
      ...r,
      group: r.type === 'brief' ? 'briefs' : r.type === 'chat' ? 'chats' : r.type === 'debrief' ? 'debriefs' : 'docs',
    }));
  const projects: Pick[] = store.data.projects
    .filter((p) => query && p.name.toLowerCase().includes(query.trim().toLowerCase()))
    .map((p) => ({
      id: p.id,
      title: p.name,
      path: '/projects/' + p.id,
      type: 'project',
      detail: store.data.briefs.filter((b) => b.project_id === p.id && !b.archived).length + ' briefs',
      group: 'projects',
    }));
  const commands: Pick[] = (Array.isArray(pc?.settings.commands) ? pc.settings.commands : []).flatMap((raw) => {
    if (!raw || typeof raw !== 'object') return [];
    const c = raw as Record<string, unknown>;
    if (
      typeof c.name !== 'string' ||
      typeof c.command !== 'string' ||
      !('$' + c.name + ' ' + c.command).toLowerCase().includes(query.trim().toLowerCase())
    )
      return [];
    return [
      {
        id: 'command:' + c.name,
        title: '$' + c.name,
        path: '/desk?command=' + encodeURIComponent(c.name),
        type: 'command',
        detail: c.command,
        group: 'commands · ' + pc!.name,
      },
    ];
  });
  const actions: Pick[] = [
    { id: 'capture', title: 'new brief', path: '/capture', type: 'action', detail: 'to brief', group: 'do' },
    {
      id: 'chat',
      title: 'new chat',
      path: '/chats/new',
      type: 'action',
      detail: pc?.name ?? 'pair a pc first',
      group: 'do',
    },
    {
      id: 'settings',
      title: 'settings',
      path: '/settings',
      type: 'action',
      detail: 'account and preferences',
      group: 'do',
    },
  ];
  const allRecords: Pick[] = query
    ? []
    : [
        ...search(store.data, '', emptyFilters).map((r) => ({ ...r, group: 'recent' })),
        ...store.data.projects.map((p) => ({
          id: p.id,
          title: p.name,
          path: '/projects/' + p.id,
          type: 'project',
          detail: 'project',
          group: 'recent',
        })),
      ];
  const recents = recent
    .flatMap((path) => {
      const row = allRecords.find((r) => r.path === path);
      return row ? [row] : [];
    })
    .slice(0, 6);
  const rows = commandMode
    ? commands
    : query.trim()
      ? [
          ...projects,
          ...found.filter((r) => r.type === 'brief'),
          ...found.filter((r) => r.type !== 'brief'),
          ...actions.filter((r) => r.title.includes(query.trim().toLowerCase())),
        ]
      : [...(recents.length ? recents : allRecords.slice(0, 4)), ...actions];
  const open = (row: Pick | undefined = rows[index], beside = false) => {
    if (row) {
      if (row.type !== 'action' && row.type !== 'command')
        saveRecent([row.path, ...recent.filter((path) => path !== row.path)].slice(0, 12));
      nav.open(row.path, row.title, { beside });
    } else if (!commandMode && query.trim()) nav.open('/capture?text=' + encodeURIComponent(query.trim()), 'new brief');
    else return;
    ui.close();
  };
  const fullSearch = () => {
    nav.open('/search?q=' + encodeURIComponent(query), 'search');
    ui.close();
  };
  useEffect(() => {
    list.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [index]);
  return (
    <div className="palette">
      <div className="palette-input">
        <Icon name={commandMode ? 'command' : 'search'} size={18} />
        <input
          autoFocus
          role="combobox"
          aria-label="jump to anything"
          aria-autocomplete="list"
          aria-controls={listId}
          aria-expanded="true"
          aria-activedescendant={rows[index] ? listId + '-' + index : undefined}
          placeholder="jump to anything"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIndex(0);
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
              e.preventDefault();
              setIndex(
                (n) => (n + (e.key === 'ArrowDown' ? 1 : -1) + Math.max(1, rows.length)) % Math.max(1, rows.length),
              );
            }
            if (e.key === 'Enter') {
              e.preventDefault();
              if (e.shiftKey) fullSearch();
              else open(undefined, e.ctrlKey || e.metaKey);
            }
          }}
        />
        <button className="palette-close" aria-label="close palette" onClick={ui.close}>
          <kbd>esc</kbd>
        </button>
      </div>
      <div ref={list} id={listId} className="palette-results" role="listbox" aria-label="jump results">
        {rows.map((r, i) => (
          <Fragment key={r.type + ':' + r.id}>
            {(i === 0 || rows[i - 1].group !== r.group) && (
              <div className="palette-group" role="presentation">
                {r.group}
                <span>{rows.filter((row) => row.group === r.group).length}</span>
              </div>
            )}
            <button
              id={listId + '-' + i}
              role="option"
              aria-selected={i === index}
              className={i === index ? 'active' : ''}
              onClick={(e) => open(r, e.ctrlKey || e.metaKey)}
            >
              <Icon
                name={
                  r.type === 'chat'
                    ? 'chats'
                    : r.type === 'project'
                      ? 'projects'
                      : r.type === 'command'
                        ? 'command'
                        : r.type === 'action'
                          ? 'plus'
                          : 'arrow'
                }
                size={17}
              />
              <span>
                <strong>
                  <Highlight text={r.title} query={query} />
                </strong>
                <small>
                  <Highlight text={r.detail} query={query} />
                </small>
              </span>
              {i === index && <kbd>enter</kbd>}
            </button>
          </Fragment>
        ))}
        {!rows.length &&
          (commandMode ? (
            <p className="palette-empty">
              {pc ? 'no matching commands from ' + pc.name : 'pair a pc to use its commands'}
            </p>
          ) : (
            <button onClick={() => open()}>
              drop “{query}” as a new brief <kbd>enter</kbd>
            </button>
          ))}
      </div>
      {!commandMode && (
        <button className="palette-search text-button" onClick={fullSearch}>
          see all {query ? hits.length : ''} in search <kbd>shift enter</kbd>
        </button>
      )}
      <footer className="mono muted">
        ↑ ↓ move · enter {commandMode ? 'review command' : 'open'} · ctrl enter beside · esc close
      </footer>
    </div>
  );
}
