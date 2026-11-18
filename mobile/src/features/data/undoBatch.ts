import type { Mutation } from './DataProvider';

/** Undo a held capture together with later edits that depend on its new rows. */
export function undoBatch(queue: Mutation[], batch: string) {
  return withoutChanges(queue, queue.filter(item => item.batch === batch));
}

export function withoutChanges(queue: Mutation[], removed: Mutation[]) {
  const created = new Set(removed.filter(item => item.verb === 'upsert').map(item => item.row.id));
  const discarded = new Set(removed.map(item => item.id));
  const references = ['id', 'shelf_id', 'folder_id', 'project_id', 'brief_id', 'chat_id'];
  let changed = true;
  while (changed) {
    changed = false;
    for (const item of queue) {
      if (discarded.has(item.id) || !references.some(field => item.row[field] != null && created.has(item.row[field]))) continue;
      discarded.add(item.id);
      if (item.verb === 'upsert' && item.row.id != null) created.add(item.row.id);
      changed = true;
    }
  }
  return queue.filter(item => !discarded.has(item.id));
}
