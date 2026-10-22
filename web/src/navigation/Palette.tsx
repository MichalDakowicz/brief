import { useState } from 'react';
import { useStore } from '../data/Store';
import { useNavigation } from './Navigation';
import { useUI } from '../ui/UI';
import { Icon } from '../ui/Icon';
import { search, emptyFilters } from '../features/search/searchRules';
export function Palette() {
  const store = useStore(),
    nav = useNavigation(),
    ui = useUI(),
    [query, setQuery] = useState(''),
    [index, setIndex] = useState(0);
  const found = search(store.data, query, emptyFilters).slice(0, 8),
    projects = store.data.projects
      .filter((p) => query && p.name.toLowerCase().includes(query.toLowerCase()))
      .map((p) => ({
        id: p.id,
        title: p.name,
        path: '/projects/' + p.id,
        type: 'project',
        detail: 'project',
        projectId: p.id,
        archived: false,
        score: 1,
      }));
  const actions = [
    {
      id: 'capture',
      title: 'new brief',
      path: '/capture',
      type: 'action',
      detail: 'n',
      projectId: null,
      archived: false,
      score: 1,
    },
    {
      id: 'chat',
      title: 'new chat',
      path: '/chats/new',
      type: 'action',
      detail: 'on your paired pc',
      projectId: null,
      archived: false,
      score: 1,
    },
    {
      id: 'settings',
      title: 'settings',
      path: '/settings',
      type: 'action',
      detail: '',
      projectId: null,
      archived: false,
      score: 1,
    },
  ];
  const rows = query
    ? [...found, ...projects, ...actions.filter((action) => action.title.includes(query.toLowerCase()))]
    : [...found.slice(0, 4), ...actions];
  const open = (beside = false) => {
    const result = rows[index];
    if (result) {
      nav.open(result.path, result.title, { beside });
      ui.close();
    } else if (query.trim()) {
      nav.open('/capture?text=' + encodeURIComponent(query), 'new brief');
      ui.close();
    }
  };
  return (
    <div className="palette">
      <div className="palette-input">
        <Icon name="search" size={20} />
        <input
          autoFocus
          aria-label="jump to anything"
          placeholder="jump to anything"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIndex(0);
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              setIndex((n) => (n + 1) % Math.max(1, rows.length));
            }
            if (e.key === 'ArrowUp') {
              e.preventDefault();
              setIndex((n) => (n - 1 + rows.length) % Math.max(1, rows.length));
            }
            if (e.key === 'Enter') {
              e.preventDefault();
              open(e.ctrlKey || e.metaKey);
            }
          }}
        />
        <kbd>esc</kbd>
      </div>
      <div className="palette-results" role="listbox" aria-label="jump results">
        {rows.map((r, i) => (
          <button
            key={r.id}
            role="option"
            aria-selected={i === index}
            className={i === index ? 'active' : ''}
            onClick={(e) => {
              nav.open(r.path, r.title, { beside: e.ctrlKey || e.metaKey });
              ui.close();
            }}
          >
            <Icon
              name={
                r.type === 'chat' ? 'chats' : r.type === 'project' ? 'projects' : r.type === 'action' ? 'plus' : 'arrow'
              }
              size={18}
            />
            <span>
              {r.title}
              <small>{store.data.projects.find((p) => p.id === r.projectId)?.name ?? r.detail}</small>
            </span>
            {i === index && <kbd>enter</kbd>}
          </button>
        ))}
        {!rows.length && (
          <button onClick={() => open()}>
            drop “{query}” as a new brief <kbd>enter</kbd>
          </button>
        )}
      </div>
      <button
        className="palette-search text-button"
        onClick={() => {
          nav.open('/search?q=' + encodeURIComponent(query), 'search');
          ui.close();
        }}
      >
        see all in search <kbd>/</kbd>
      </button>
      <footer className="mono muted">↑ ↓ move · enter open · ctrl enter open beside · esc close</footer>
    </div>
  );
}
