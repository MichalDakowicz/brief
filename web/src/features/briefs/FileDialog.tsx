import { useState } from 'react';
import { planFiling } from './filing';
import type { Brief } from '@brief/core';
import { useStore } from '../../data/Store';
import { useUI } from '../../ui/UI';
import { Button } from '../../ui/Button';
import { Icon } from '../../ui/Icon';
export function FileDialog({ briefs }: { briefs: Brief[] }) {
  const store = useStore(),
    ui = useUI(),
    [picked, setPicked] = useState<string[]>([]),
    [query, setQuery] = useState(''),
    [busy, setBusy] = useState(false);
  const submit = async (targets = picked) => {
    setBusy(true);
    try {
      const { changes, undo } = planFiling(store.data, briefs, targets, () => crypto.randomUUID());
      await store.transact(changes);
      ui.close();
      ui.toast('filed', () => void store.transact(undo).catch(ui.report));
    } catch (e) {
      ui.report(e);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="file-dialog">
      <p className="secondary">{briefs.length === 1 ? briefs[0].text : briefs.length + ' briefs'}</p>
      <input
        aria-label="find a project"
        placeholder="find a project…"
        autoFocus
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <div className="project-picks">
        {store.data.shelves.map((shelf) => (
          <section key={shelf.id}>
            <h3 className="section-label">{shelf.name}</h3>
            {store.data.projects
              .filter((p) => p.shelf_id === shelf.id && p.name.toLowerCase().includes(query.toLowerCase()))
              .map((p) => (
                <button
                  key={p.id}
                  className="pick-row"
                  aria-pressed={picked.includes(p.id)}
                  onClick={() =>
                    setPicked((old) => (old.includes(p.id) ? old.filter((id) => id !== p.id) : [...old, p.id]))
                  }
                >
                  <span className="mini-project" style={{ background: p.color }}>
                    <Icon name={p.icon} size={18} />
                  </span>
                  <span>{p.name}</span>
                  {picked.includes(p.id) && <Icon name="check" size={18} />}
                </button>
              ))}
          </section>
        ))}
      </div>
      <div className="dialog-actions">
        <Button onClick={() => void submit([])}>to brief</Button>
        <Button tone="live" disabled={busy || !picked.length} onClick={() => void submit()}>
          file {picked.length > 1 ? 'to ' + picked.length + ' projects' : 'it'}
        </Button>
      </div>
    </div>
  );
}
