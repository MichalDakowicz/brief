import { age, stateLabels, type State } from '@brief/core';
import { useStore } from '../../data/Store';
const record = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
export function BriefHistory({ id }: { id: string }) {
  const store = useStore(),
    events = store.data.brief_history
      .filter((h) => h.brief_id === id)
      .sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)));
  return (
    <div className="history-lines">
      {!events.length && <p className="mono muted">no changes recorded yet</p>}
      {events.map((h, i) => {
        const before = record(h.before_value),
          after = record(h.after_value),
          words = before.text && before.text !== after.text ? String(before.text) : '';
        const changes = [
          before.text !== after.text && 'wording',
          before.kind !== after.kind && 'kind',
          before.state !== after.state && 'state',
          before.importance !== after.importance && 'importance',
          before.project_id !== after.project_id && 'project',
          before.archived !== after.archived && (after.archived ? 'archived' : 'brought back'),
        ].filter(Boolean);
        return (
          <div key={String(h.id ?? i)}>
            <p>
              {h.action === 'created' ? 'created' : changes.join(' · ') || String(h.action ?? 'changed')}
              {before.state !== after.state && after.state
                ? ' · ' + (stateLabels[after.state as State] ?? String(after.state))
                : ''}
            </p>
            <small className="mono muted">{h.created_at ? age(String(h.created_at)) : ''}</small>
            {words && (
              <details>
                <summary>previous wording</summary>
                <p>{words}</p>
              </details>
            )}
          </div>
        );
      })}
    </div>
  );
}
