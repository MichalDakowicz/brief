import type { StoreValue } from '../../data/storeTypes';

export async function fileDraggedBriefs(store: Pick<StoreValue, 'data' | 'transact'>, raw: string, projectId: string) {
  const ids: unknown = JSON.parse(raw);
  if (!Array.isArray(ids) || !ids.length || !ids.every((id) => typeof id === 'string'))
    throw new Error('these dragged briefs could not be filed');
  if (!store.data.projects.some((project) => project.id === projectId)) throw new Error('project not here');
  const briefs = store.data.briefs.filter((brief) => ids.includes(brief.id));
  if (!briefs.length) throw new Error('briefs not here');
  await store.transact(
    briefs.map((brief) => ({ table: 'briefs', verb: 'update', row: { id: brief.id, project_id: projectId } })),
  );
  return () =>
    store.transact(
      briefs.map((brief) => ({ table: 'briefs', verb: 'update', row: { id: brief.id, project_id: brief.project_id } })),
    );
}
