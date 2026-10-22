import { briefLane, kinds, linkedChats, stateLabels, type Brief, type Snapshot, type State } from '@brief/core';
export type ProjectFilters = { kinds: string[]; states: string[]; agents: string[] };
export const emptyProjectFilters: ProjectFilters = { kinds: [], states: [], agents: [] };
export type ProjectGroup = { id: string; label: string; briefs: Brief[] };
export function projectGroups(
  data: Snapshot,
  briefs: Brief[],
  view: string,
  boardBy: string,
  filters: ProjectFilters,
  finished: boolean,
): ProjectGroup[] {
  const rows = briefs
    .filter(
      (brief) =>
        (!filters.kinds.length || filters.kinds.includes(brief.kind)) &&
        (!filters.states.length || filters.states.includes(briefLane(brief, data))) &&
        (!filters.agents.length ||
          filters.agents.includes(linkedChats(brief.id, data)[0]?.agent ?? brief.agent ?? 'you')),
    )
    .sort((a, b) => a.position - b.position || b.created_at.localeCompare(a.created_at));
  const active = rows.filter((b) => !b.archived);
  if (view === 'kind' || (view === 'board' && boardBy === 'kind'))
    return [...(data.user_settings[0]?.kind_order ?? kinds)].map((kind) => ({
      id: kind,
      label: kind,
      briefs: active.filter((b) => b.kind === kind),
    }));
  if (view === 'days')
    return [...new Set(active.map((b) => b.created_at.slice(0, 10)))]
      .sort()
      .reverse()
      .map((day) => ({
        id: day,
        label: dayLabel(day),
        briefs: active.filter((b) => b.created_at.startsWith(day)),
      }));
  return ['blocked', 'doing', 'back', 'open', ...(finished || view === 'board' ? ['done', 'parked'] : [])].map(
    (state) => ({
      id: state,
      label: state === 'back' ? 'back' : stateLabels[state as State],
      briefs: active.filter((b) => briefLane(b, data) === state),
    }),
  );
}
function dayLabel(iso: string) {
  const today = new Date(),
    date = new Date(iso + 'T12:00:00'),
    yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  return date.toDateString() === today.toDateString()
    ? 'today'
    : date.toDateString() === yesterday.toDateString()
      ? 'yesterday'
      : date.toLocaleDateString('en-GB', {
          day: 'numeric',
          month: 'short',
          ...(date.getFullYear() !== today.getFullYear() ? { year: 'numeric' as const } : {}),
        });
}
