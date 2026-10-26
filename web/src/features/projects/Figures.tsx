import { useState } from 'react';
import { briefLane, kinds, stateLabels, isOnline, type Brief, type Project, type State } from '@brief/core';
import { useDraft } from '../../lib/useDraft';
import { useStore } from '../../data/Store';
import { useNavigation } from '../../navigation/Navigation';
import { IconButton } from '../../ui/Button';
import { KindGlyph } from '../../ui/KindGlyph';
const states = ['blocked', 'doing', 'back', 'open', 'done', 'parked'] as const;
const stateColors = ['#fbbf24', '#a3e635', '#8b5cf6', '#9b9fa6', '#6d9670', '#454a52'];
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
      <div className="figures-content">
        <div className="row spread">
          <h2>figures</h2>
          <span className="mono muted figure-total">
            {project.name} · {active.length}
          </span>
          <IconButton name="close" label="close figures" onClick={onClose} />
        </div>
        <h3 className="section-label">where it stands</h3>
        <div
          className="figure-status-bar"
          role="img"
          aria-label={states
            .map(
              (state) =>
                (state === 'back' ? 'back' : stateLabels[state as State]) +
                ' ' +
                active.filter((b) => briefLane(b, store.data) === state).length,
            )
            .join(', ')}
        >
          {states.map((state, index) => {
            const count = active.filter((b) => briefLane(b, store.data) === state).length;
            return count ? <span key={state} style={{ flex: count, background: stateColors[index] }} /> : null;
          })}
        </div>
        <div className="figure-status-legend">
          {states.map((state, index) => (
            <div className="figure-count" key={state}>
              <i style={{ background: stateColors[index] }} />
              <span>{state === 'back' ? 'back' : stateLabels[state as State]}</span>
              <span className="mono muted">{active.filter((b) => briefLane(b, store.data) === state).length}</span>
            </div>
          ))}
        </div>
        <h3 className="section-label">by kind</h3>
        {order.map((kind) => (
          <div className="figure-kind" key={kind}>
            <KindGlyph kind={kind} />
            <span>
              {kind}
              <i className="figure-kind-track">
                <i
                  style={{
                    width:
                      (active.length ? (active.filter((b) => b.kind === kind).length / active.length) * 100 : 0) + '%',
                  }}
                />
              </i>
            </span>
            <span className="mono muted">{active.filter((b) => b.kind === kind).length}</span>
          </div>
        ))}
        <h3 className="section-label">its desk</h3>
        <button
          className="text-button mono muted"
          onClick={() => nav.open('/desk', pc?.name ?? 'desk', { beside: true })}
        >
          <i className={'figure-pc-dot ' + (isOnline(pc) ? 'online' : '')} />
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
              <i className={'figure-job-dot ' + chat.state} />
              <span>{chat.title}</span>
              <small className="mono muted">{chat.step ?? chat.state.replace('_', ' ')}</small>
            </button>
          ))}
      </div>
    </aside>
  );
}
