import { briefLane, canMoveTo, kinds, type Brief, type Snapshot, type Change } from '@brief/core';
import { acknowledgeBriefDebriefs } from '../briefs/briefStateChanges.ts';

export function projectMove(data: Snapshot, projectId: string, ids: string[], group: string, kind: boolean) {
  const rows = data.briefs.filter((b) => b.project_id === projectId && !b.archived);
  const moving = rows.filter((b) => ids.includes(b.id));
  if (!moving.length) return [];
  if (kind) {
    if (!kinds.includes(group as Brief['kind'])) return [];
    return moving.filter((b) => b.kind !== group).map((b) => ({ id: b.id, kind: group as Brief['kind'] }));
  }
  if (!canMoveTo(group)) return [];
  if (data.questions.some((q) => moving.some((b) => b.id === q.brief_id) && !q.answered_at && !q.dismissed_at))
    throw new Error('answer questions first');
  return moving
    .filter((b) => b.state !== group || b.agent !== null || briefLane(b, data) === 'back')
    .map((b) => ({ id: b.id, state: group, agent: null }));
}

export function projectMoveChanges(
  data: Snapshot,
  projectId: string,
  ids: string[],
  group: string,
  kind: boolean,
  now: string,
): Change[] {
  const rows = projectMove(data, projectId, ids, group, kind);
  const changes: Change[] = rows.map((row) => ({ table: 'briefs', verb: 'update', row }));
  if (!kind) {
    changes.push(
      ...acknowledgeBriefDebriefs(
        data,
        rows.map((row) => row.id),
        now,
      ),
    );
  }
  return changes;
}

// Keep hidden/filtered records in their original slots when reordering a visible lane.
export function projectReorder(all: Brief[], visible: Brief[], ids: string[], before: string | null) {
  const moving = visible.filter((row) => ids.includes(row.id));
  if (!moving.length || (before !== null && ids.includes(before))) return [];
  const orderedVisible = visible.filter((row) => !ids.includes(row.id));
  const insertion = before === null ? orderedVisible.length : orderedVisible.findIndex((row) => row.id === before);
  if (insertion < 0) return [];
  orderedVisible.splice(insertion, 0, ...moving);
  if (orderedVisible.every((row, index) => row.id === visible[index].id)) return [];
  const visibleIds = new Set(visible.map((b) => b.id));
  let index = 0;
  return all
    .slice()
    .sort((a, b) => a.position - b.position || b.created_at.localeCompare(a.created_at))
    .map((row) => (visibleIds.has(row.id) ? orderedVisible[index++] : row))
    .flatMap((row, position) => (row.position === position ? [] : [{ id: row.id, position }]));
}
