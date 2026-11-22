import { searchEmptyCopy } from '@brief/ui';
import { Highlight } from '../../ui/Highlight';
import { useEffect, useMemo, useRef, useState } from 'react';
import { stateLabels, kinds, type State } from '@brief/core';
import { useStore } from '../../data/Store';
import { useUI } from '../../ui/UI';
import { useNavigation } from '../../navigation/Navigation';
import { Icon } from '../../ui/Icon';
import { Button } from '../../ui/Button';
import { search, type Filters } from './searchRules';
export function Search({ params }: { params: URLSearchParams }) {
  const store = useStore(),
    ui = useUI(),
    nav = useNavigation(),
    query = params.get('q') ?? '',
    filters = useMemo<Filters>(
      () => ({
        project: params.getAll('project'),
        kind: params.getAll('kind'),
        state: params.getAll('state'),
        time: params.get('time') ?? '',
        from: params.get('from') ?? '',
      }),
      [params],
    ),
    [index, setIndex] = useState(0),
    [order, setOrder] = useState('by project'),
    resultList = useRef<HTMLDivElement>(null);
  const empty = searchEmptyCopy(query.trim());
  const projectSearch = params.get('type') === 'projects';
  const results = useMemo(
    () => search(store.data, query, filters).filter((hit) => !projectSearch || hit.type === 'project'),
    [store.data, query, filters, projectSearch],
  );
  const update = (q: string, f = filters) => {
    setIndex(0);
    const p = new URLSearchParams();
    if (projectSearch) p.set('type', 'projects');
    if (q) p.set('q', q);
    for (const key of ['project', 'kind', 'state'] as const) for (const value of f[key]) p.append(key, value);
    if (f.time) p.set('time', f.time);
    if (f.from) p.set('from', f.from);
    nav.open('/search' + (p.size ? '?' + p : ''), 'search', { replace: true });
  };
  const toggle = (key: 'project' | 'kind' | 'state', value: string) =>
    update(query, {
      ...filters,
      [key]: filters[key].includes(value) ? filters[key].filter((x) => x !== value) : [...filters[key], value],
    });
  const filterMenu = (key: string) => {
    if (key === 'project')
      ui.menu('project', [
        {
          label: 'to brief',
          detail: filters.project.includes('unfiled') ? '✓' : '',
          action: () => toggle('project', 'unfiled'),
        },
        ...store.data.projects.map((p) => ({
          label: p.name,
          detail: filters.project.includes(p.id) ? '✓' : '',
          action: () => toggle('project', p.id),
        })),
      ]);
    if (key === 'kind')
      ui.menu(
        'kind',
        kinds.map((kind) => ({
          label: kind,
          detail: filters.kind.includes(kind) ? '✓' : '',
          action: () => toggle('kind', kind),
        })),
      );
    if (key === 'state')
      ui.menu(
        'state',
        Object.entries(stateLabels).map(([state, label]) => ({
          label,
          detail: filters.state.includes(state) ? '✓' : '',
          action: () => toggle('state', state),
        })),
      );
    if (key === 'time')
      ui.menu(
        'time',
        ['any time', 'today', 'this week', 'this month'].map((time) => ({
          label: time,
          action: () => update(query, { ...filters, time: time === 'any time' ? '' : time }),
        })),
      );
    if (key === 'from')
      ui.menu(
        'from',
        ['everything', 'briefs', 'projects', 'chats', 'debriefs', 'docs'].map((from) => ({
          label: from,
          action: () => update(query, { ...filters, from: from === 'everything' ? '' : from }),
        })),
      );
  };
  const projects = [...new Set([...store.data.projects.map((p) => p.id), ...results.map((r) => r.projectId), null])],
    groups =
      order === 'by project'
        ? projects.map((id) => ({
            id: id ?? 'unfiled',
            label: store.data.projects.find((p) => p.id === id)?.name ?? (id ? 'project unavailable' : 'to brief'),
            rows: results.filter((r) => r.projectId === id),
          }))
        : [{ id: 'all', label: 'all', rows: results }];
  const displayed = groups.flatMap((group) => group.rows);
  const resultPath = (path: string) =>
    path + (query.trim() && path.startsWith('/brief/') ? '?highlight=' + encodeURIComponent(query) : '');
  useEffect(() => {
    resultList.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [index]);
  return (
    <div className="search-page">
      <div className="search-field">
        <Icon name="search" size={21} />
        <input
          aria-label="search every brief and line"
          autoFocus
          placeholder="find a brief, a line, a chat…"
          value={query}
          onChange={(e) => update(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              setIndex((n) => Math.max(0, Math.min(results.length - 1, n + 1)));
            }
            if (e.key === 'ArrowUp') {
              e.preventDefault();
              setIndex((n) => Math.max(0, n - 1));
            }
            if (e.key === 'Enter' && displayed[index]) {
              e.preventDefault();
              nav.open(resultPath(displayed[index].path), displayed[index].title, { beside: e.ctrlKey || e.metaKey });
            }
          }}
        />
        {query && (
          <button aria-label="clear search" onClick={() => update('')}>
            <Icon name="close" size={16} />
          </button>
        )}
      </div>
      <div className="search-filters">
        {(['project', 'kind', 'state', 'time', 'from'] as const).map((key) => {
          const selected = Array.isArray(filters[key])
            ? (filters[key] as string[])
            : filters[key]
              ? [String(filters[key])]
              : [];
          const label = selected.length
            ? selected
                .map((v) =>
                  key === 'state'
                    ? stateLabels[v as State]
                    : key === 'project'
                      ? (store.data.projects.find((p) => p.id === v)?.name ?? 'to brief')
                      : v,
                )
                .join(', ')
            : key;
          return (
            <button key={key} className={'chip ' + (selected.length ? 'picked' : '')} onClick={() => filterMenu(key)}>
              {label}
              <Icon name="down" size={12} />
            </button>
          );
        })}
        <button
          className="text-button mono muted"
          onClick={() => {
            update(query, { project: [], kind: [], state: [], time: '', from: '' });
          }}
        >
          clear
        </button>
      </div>
      <div className="row spread search-count mono muted">
        <span role="status">{results.length} found · every line, archive included</span>
        <button
          className="text-button"
          onClick={() =>
            ui.menu(
              'order',
              ['by project', 'best match'].map((value) => ({ label: value, action: () => setOrder(value) })),
            )
          }
        >
          {order}
          <Icon name="down" size={12} />
        </button>
      </div>
      <div ref={resultList} className="search-results" role="listbox" aria-label="search results">
        {groups.map(
          (group) =>
            group.rows.length > 0 && (
              <section key={group.id}>
                <h2 className="section-label">
                  {group.label} <span>{group.rows.length}</span>
                </h2>
                {group.rows.map((result) => (
                  <button
                    role="option"
                    aria-selected={displayed[index]?.id === result.id}
                    className={
                      'search-result ' +
                      (displayed[index]?.id === result.id ? 'focused' : '') +
                      (result.fuzzy ? ' close-match' : '')
                    }
                    key={result.id}
                    onClick={(e) =>
                      nav.open(resultPath(result.path), result.title, {
                        beside: e.ctrlKey || e.metaKey,
                        newTab: e.shiftKey,
                      })
                    }
                  >
                    <Icon
                      name={
                        result.type === 'chat' || result.type === 'debrief'
                          ? 'chats'
                          : result.type === 'project'
                            ? 'projects'
                            : result.type === 'doc'
                              ? 'doc'
                              : 'arrow'
                      }
                      size={18}
                    />
                    <span>
                      <strong>
                        <Highlight text={result.title} query={query} />
                      </strong>
                      <small>
                        {result.type}
                        {result.archived ? ' · archive' : ''}
                        {result.fuzzy ? ' · close match' : ''}
                        {result.detail && (
                          <>
                            {' '}
                            · <Highlight text={result.detail} query={query} />
                          </>
                        )}
                      </small>
                    </span>
                    <Icon name="next" size={16} />
                  </button>
                ))}
              </section>
            ),
        )}
      </div>
      {results.length === 0 && (
        <div className="empty-state">
          <h2>{empty.title}</h2>
          <p className="mono muted">{empty.detail}</p>
          <Button tone="live" onClick={() => nav.open('/capture?text=' + encodeURIComponent(query), 'new brief')}>
            drop as a new brief
          </Button>
        </div>
      )}
      <div className="search-keys mono muted">↑ ↓ move · enter opens · ctrl enter beside · shift click a new tab</div>
    </div>
  );
}
