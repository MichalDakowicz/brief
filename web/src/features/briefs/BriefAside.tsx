import { useState } from 'react';
import { safeExternal, type Brief } from '@brief/core';
import { useStore } from '../../data/Store';
import { useNavigation } from '../../navigation/Navigation';
import { useUI } from '../../ui/UI';
import { Icon } from '../../ui/Icon';
import { BriefList } from './BriefList';
import { NameDialog } from '../projects/NameDialog';
export function BriefAside({ brief }: { brief: Brief }) {
  const store = useStore(),
    nav = useNavigation(),
    ui = useUI(),
    id = brief.id,
    [history, setHistory] = useState(false),
    project = store.data.projects.find((p) => p.id === brief.project_id),
    docs = store.data.brief_docs.filter((d) => d.brief_id === id);
  const attach = () =>
    ui.dialog({
      title: 'attach a link or a repo path',
      body: (
        <NameDialog
          save={(ref) =>
            store.mutate('brief_docs', 'upsert', { id: crypto.randomUUID(), brief_id: id, ref, label: null })
          }
        />
      ),
    });
  const docOpen = (ref: string) => {
    const url = safeExternal(ref);
    if (url) window.open(url, '_blank', 'noopener,noreferrer');
    else {
      const pc = store.data.pcs.find((p) => p.id === store.data.user_settings[0]?.selected_pc_id) ?? store.data.pcs[0];
      if (!pc) {
        ui.toast('pair with your pc to open a repo path');
        return;
      }
      nav.open('/desk?path=' + encodeURIComponent(ref), 'desk', { beside: true });
    }
  };
  return (
    <aside className="brief-aside">
      <section>
        <h2 className="section-label">
          docs <span>{docs.length}</span>
        </h2>
        {docs.map((d) => (
          <div className="doc-card" key={d.id}>
            <button onClick={() => docOpen(d.ref)}>
              <Icon name={safeExternal(d.ref) ? 'link' : 'doc'} size={18} />
              <div>
                <strong>{d.label ?? d.ref}</strong>
                <small>{safeExternal(d.ref) ? new URL(d.ref).host : d.ref}</small>
              </div>
              <Icon name="arrow" size={16} />
            </button>
            <button
              className="text-button muted"
              aria-label="remove document"
              onClick={() =>
                void store
                  .defer([{ table: 'brief_docs', verb: 'delete', row: { id: d.id } }])
                  .then((undo) => ui.toast('doc removed', undo))
                  .catch(ui.report)
              }
            >
              ×
            </button>
          </div>
        ))}
        <button className="text-button muted" onClick={attach}>
          attach a link or a repo path <Icon name="plus" size={14} />
        </button>
      </section>
      <section>
        <button className="text-button section-label" onClick={() => setHistory(!history)}>
          history <Icon name={history ? 'down' : 'next'} size={14} />
        </button>
        {history && (
          <div className="history-lines">
            {store.data.brief_history
              .filter((h) => h.brief_id === id)
              .map((h, i) => (
                <div key={String(h.id ?? i)}>
                  <small className="mono muted">{String(h.created_at ?? '')}</small>
                  <p>{String(h.action ?? h.event ?? 'changed')}</p>
                  {!!h.before && <pre>{JSON.stringify(h.before, null, 2)}</pre>}
                </div>
              ))}
          </div>
        )}
      </section>
      {project && (
        <section>
          <div className="row spread">
            <h2 className="section-label">more in {project.name}</h2>
            <button
              className="text-button mono muted"
              onClick={() => nav.open('/projects/' + project.id, project.name)}
            >
              all ›
            </button>
          </div>
          <BriefList
            briefs={store.data.briefs
              .filter((b) => b.project_id === project.id && b.id !== id && !b.archived)
              .slice(0, 5)}
            label={'more in ' + project.name}
          />
        </section>
      )}
    </aside>
  );
}
