import { useState } from 'react';
import { briefLane, kinds, stateLabels, type Brief, type Project, type State } from '@brief/core';
import { useDraft } from '../../lib/useDraft';
import { useStore } from '../../data/Store';
import { useNavigation } from '../../navigation/Navigation';
import { IconButton } from '../../ui/Button';
export function Figures({ project, briefs, onClose }: { project: Project; briefs: Brief[]; onClose: () => void }) {
  const store = useStore(),
    nav = useNavigation(),
    [width, setWidth] = useDraft('brief-web:figures-width', 300),
    [dragging, setDragging] = useState(false),
    active = briefs.filter((b) => !b.archived),
    pc = store.data.pcs.find((p) => p.id === store.data.user_settings[0]?.selected_pc_id) ?? store.data.pcs[0],
    chats = store.data.chats.filter((c) => c.project_id === project.id),
    order = store.data.user_settings[0]?.kind_order ?? kinds;
  return (
    <aside className={'figures' + (dragging ? ' resizing' : '')} style={{ width }}>
      <div
        className="figures-resize"
        role="slider"
        tabIndex={0}
        aria-label="figures width"
        aria-valuemin={260}
        aria-valuemax={440}
        aria-valuenow={width}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
            e.preventDefault();
            setWidth(Math.max(260, Math.min(440, width + (e.key === 'ArrowLeft' ? 10 : -10))));
          }
          if (e.key === 'Home') setWidth(300);
        }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          setDragging(true);
        }}
        onPointerMove={(e) => {
          if (dragging)
            setWidth(
              Math.max(
                260,
                Math.min(440, Math.round(e.currentTarget.parentElement!.getBoundingClientRect().right - e.clientX)),
              ),
            );
        }}
        onPointerUp={() => setDragging(false)}
        onPointerCancel={() => setDragging(false)}
      >
        {dragging && <span>{width}</span>}
      </div>
      <div className="row spread">
        <h2 className="section-label">figures</h2>
        <IconButton name="close" label="close figures" onClick={onClose} />
      </div>
      <p className="mono muted">
        {project.name} · {active.length}
      </p>
      <h3 className="section-label">where it stands</h3>
      {['blocked', 'doing', 'back', 'open', 'done', 'parked'].map((state) => (
        <div className={'figure-count ' + (state === 'blocked' ? 'amber' : '')} key={state}>
          <span>{state === 'back' ? 'back' : stateLabels[state as State]}</span>
          <span className="mono muted">{active.filter((b) => briefLane(b, store.data) === state).length}</span>
        </div>
      ))}
      <h3 className="section-label">by kind</h3>
      {order.map((kind) => (
        <div className="figure-count" key={kind}>
          <span>{kind}</span>
          <span className="mono muted">{active.filter((b) => b.kind === kind).length}</span>
        </div>
      ))}
      <h3 className="section-label">its desk</h3>
      <button
        className="text-button mono muted"
        onClick={() => nav.open('/desk', pc?.name ?? 'desk', { beside: true })}
      >
        {pc?.name ?? 'no pc paired'}
      </button>
      {chats
        .slice()
        .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
        .slice(0, 4)
        .map((chat) => (
          <button
            className="figures-job"
            key={chat.id}
            onClick={() => nav.open('/chats/' + chat.id, chat.title, { beside: true })}
          >
            <span>{chat.title}</span>
            <small className="mono muted">{chat.step ?? chat.state.replace('_', ' ')}</small>
          </button>
        ))}
    </aside>
  );
}
