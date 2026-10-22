import { useState, useEffect } from 'react';
import { useStore } from '../../data/Store';
import { useUI } from '../../ui/UI';
import { BriefList } from './BriefList';
import { Icon } from '../../ui/Icon';
export function Inbox() {
  const store = useStore(),
    ui = useUI(),
    [sort, setSort] = useState('newest first'),
    [today] = useState(() => new Date()),
    all = store.data.briefs.filter((b) => !b.archived),
    waiting = all.filter((b) =>
      store.data.questions.some((q) => q.brief_id === b.id && !q.answered_at && !q.dismissed_at),
    ),
    unfiled = all
      .filter((b) => !b.project_id && !waiting.includes(b))
      .sort((a, b) =>
        sort === 'by type'
          ? a.kind.localeCompare(b.kind)
          : sort === 'oldest first'
            ? Date.parse(a.created_at) - Date.parse(b.created_at)
            : Date.parse(b.created_at) - Date.parse(a.created_at),
      );
  useEffect(() => {
    const step = () =>
      setSort((old) => (old === 'newest first' ? 'oldest first' : old === 'oldest first' ? 'by type' : 'newest first'));
    document.addEventListener('brief:sort-inbox', step);
    return () => document.removeEventListener('brief:sort-inbox', step);
  }, []);
  const day = (date: string) => {
    const d = new Date(date);
    return d.toDateString() === today.toDateString()
      ? 'today'
      : new Date(today.getTime() - 86400000).toDateString() === d.toDateString()
        ? 'yesterday'
        : d
            .toLocaleDateString('en-GB', {
              weekday: 'short',
              day: 'numeric',
              month: 'short',
            })
            .toLowerCase();
  };
  return (
    <div className="reading-page inbox-page">
      <header className="page-heading">
        <h1>
          inbox <span className="muted">{waiting.length + unfiled.length}</span>
        </h1>
        <button
          className="text-button mono muted"
          onClick={() =>
            ui.menu(
              'sort',
              ['newest first', 'oldest first', 'by type'].map((s) => ({
                label: s,
                action: () => setSort(s),
              })),
            )
          }
        >
          {sort}
          <Icon name="down" size={14} />
        </button>
      </header>
      {waiting.length > 0 && (
        <section>
          <h2 className="section-label amber">
            needs you <span>{waiting.length}</span>
          </h2>
          <BriefList briefs={waiting} label="needs you" />
        </section>
      )}
      <section>
        <h2 className="section-label">
          to brief <span>{unfiled.length}</span>
        </h2>
        {[...new Set(unfiled.map((b) => day(b.created_at)))].map((label) => (
          <section className="day-group" key={label}>
            <h3 className="day-label">{label}</h3>
            <BriefList briefs={unfiled.filter((b) => day(b.created_at) === label)} file label={label} />
          </section>
        ))}
      </section>
      {!waiting.length && !unfiled.length && (
        <div className="empty-state">
          <Icon name="inbox" size={40} />
          <h2>nothing waiting</h2>
        </div>
      )}
    </div>
  );
}
