import type { Change, Mutation } from '@brief/core';
export function queueChanges(
  changes: Change[],
  userId: string,
  batch: string,
  id: () => string,
  releaseAt?: number,
): Mutation[] {
  return changes.map((change, index) => ({
    ...change,
    id: id(),
    batch: batch + ':' + Math.floor(index / 100),
    key: change.key ?? 'id',
    row: change.verb === 'upsert' ? { ...change.row, user_id: userId } : change.row,
    ...(releaseAt ? { held: true, releaseAt } : {}),
  }));
}
export function removeBatch(queue: Mutation[], prefix: string) {
  return queue.filter((change) => change.batch !== prefix && !change.batch.startsWith(prefix + ':'));
}
