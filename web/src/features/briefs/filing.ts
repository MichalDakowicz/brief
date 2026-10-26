import type { Brief, Change, Snapshot } from '@brief/core';
export function planFiling(data: Snapshot, briefs: Brief[], targets: string[], id: () => string) {
  const changes: Change[] = [],
    undo: Change[] = [];
  for (const brief of briefs) {
    const destinations: (string | null)[] = targets.length ? targets : [null];
    destinations.forEach((projectId, index) => {
      if (index === 0) {
        changes.push({ table: 'briefs', verb: 'update', row: { id: brief.id, project_id: projectId } });
        undo.push({ table: 'briefs', verb: 'update', row: { id: brief.id, project_id: brief.project_id } });
        return;
      }
      const briefId = id();
      changes.push({
        table: 'briefs',
        verb: 'upsert',
        row: { ...brief, id: briefId, project_id: projectId, state: brief.state === 'blocked' ? 'open' : brief.state },
      });
      undo.push({ table: 'briefs', verb: 'delete', row: { id: briefId } });
      // Picture notes pair a line and attachment by identity. Keep that pair on copies.
      const lineIds = new Map(
        data.brief_lines.filter((line) => line.brief_id === brief.id).map((line) => [line.id, id()]),
      );
      for (const table of ['brief_lines', 'brief_docs', 'questions', 'attachments'] as const) {
        for (const child of data[table].filter((row) => row.brief_id === brief.id)) {
          const childId = table === 'brief_lines' || table === 'attachments' ? lineIds.get(child.id) : undefined;
          changes.push({ table, verb: 'upsert', row: { ...child, id: childId ?? id(), brief_id: briefId } });
        }
      }
      if (brief.state !== 'blocked' && data.questions.some((q) => q.brief_id === brief.id))
        changes.push({
          table: 'briefs',
          verb: 'update',
          row: { id: briefId, state: brief.state, agent: brief.agent ?? null },
        });
    });
  }
  return { changes, undo };
}
