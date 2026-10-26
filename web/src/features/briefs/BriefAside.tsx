import { useLayoutEffect, useRef, useState } from 'react';
import { age, briefLane, stateLabels, type State, type Brief } from '@brief/core';
import { useStore } from '../../data/Store';
import { useNavigation } from '../../navigation/Navigation';
import { useUI } from '../../ui/UI';
import { Icon, KindGlyph } from '../../ui/Icon';
import { BriefHistory } from './BriefHistory';
import { BriefDoc } from './BriefDoc';
import { docReference } from './docReference';
import { currentBrief } from './threadPlan';

export function BriefAside({ brief }: { brief: Brief }) {
  const store = useStore(),
    nav = useNavigation(),
    ui = useUI(),
    id = brief.id,
    [history, setHistory] = useState(false),
    [attaching, setAttaching] = useState(false),
    [ref, setRef] = useState(''),
    [busy, setBusy] = useState(false),
    saving = useRef(false),
    latest = useRef(store),
    trigger = useRef<HTMLButtonElement>(null),
    project = store.data.projects.find((p) => p.id === brief.project_id),
    docs = store.data.brief_docs.filter((d) => d.brief_id === id),
    events = store.data.brief_history.filter((event) => event.brief_id === id),
    lastEvent = [...events].sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))[0];
  useLayoutEffect(() => {
    latest.current = store;
  }, [store]);
  const attach = async () => {
    if (!ref.trim() || saving.current) return;
    saving.current = true;
    setBusy(true);
    try {
      currentBrief(latest.current.data, id);
      const value = docReference(ref);
      if (latest.current.data.brief_docs.some((doc) => doc.brief_id === id && doc.ref === value)) {
        ui.toast('already attached');
        return;
      }
      const docId = crypto.randomUUID();
      await store.mutate('brief_docs', 'upsert', { id: docId, brief_id: id, ref: value, label: null });
      ui.toast('doc attached', () => void store.mutate('brief_docs', 'delete', { id: docId }).catch(ui.report));
      setRef('');
      setAttaching(false);
      requestAnimationFrame(() => trigger.current?.focus());
    } catch (error) {
      ui.report(error);
    } finally {
      saving.current = false;
      setBusy(false);
    }
  };
  return (
    <aside className="brief-aside">
      <section>
        <h2 className="section-label">
          docs <span>{docs.length}</span>
        </h2>
        {docs.map((doc) => (
          <BriefDoc key={doc.id} doc={doc} />
        ))}
        {attaching ? (
          <form
            className="attach-box"
            onSubmit={(e) => {
              e.preventDefault();
              void attach();
            }}
          >
            <input
              autoFocus
              aria-label="link or repo path"
              placeholder="paste a link or repo path…"
              value={ref}
              onChange={(e) => setRef(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  e.preventDefault();
                  setAttaching(false);
                  requestAnimationFrame(() => trigger.current?.focus());
                }
              }}
            />
            <div className="row">
              <button className="chip" disabled={busy || !ref.trim()} type="submit">
                attach
              </button>
              <button type="button" className="text-button muted" onClick={() => setAttaching(false)}>
                cancel
              </button>
            </div>
          </form>
        ) : (
          <button ref={trigger} className="attach-doc" onClick={() => setAttaching(true)}>
            attach a link or a repo path <Icon name="plus" size={14} />
          </button>
        )}
      </section>
      <section>
        <button className="text-button section-label" aria-expanded={history} onClick={() => setHistory(!history)}>
          history <Icon name={history ? 'down' : 'next'} size={14} />
          <span>
            {events.length}
            {lastEvent?.created_at ? ' · last ' + age(String(lastEvent.created_at)) : ''}
          </span>
        </button>
        {history && <BriefHistory id={id} />}
      </section>
      {project && !history && (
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
          {store.data.briefs
            .filter((b) => b.project_id === project.id && b.id !== id && !b.archived)
            .slice(0, 5)
            .map((b) => (
              <button className="brief-related" key={b.id} onClick={() => nav.open('/brief/' + b.id, b.text)}>
                <KindGlyph kind={b.kind} />
                <span>{b.text}</span>
                <small
                  className={
                    briefLane(b, store.data) === 'blocked'
                      ? 'amber'
                      : ['doing', 'back'].includes(briefLane(b, store.data))
                        ? 'live'
                        : ''
                  }
                >
                  {briefLane(b, store.data) === 'back' ? 'back' : stateLabels[briefLane(b, store.data) as State]}
                  {b.agent ? ' · ' + b.agent : ''}
                </small>
              </button>
            ))}
        </section>
      )}
    </aside>
  );
}
