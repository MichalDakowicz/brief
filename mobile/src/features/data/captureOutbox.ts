import type { Mutation, Snapshot } from './DataProvider';
import { withoutChanges } from './undoBatch';

const references = ['id', 'shelf_id', 'folder_id', 'project_id', 'brief_id', 'chat_id'];

/** Ready captures can pass an unrelated held undo, but never a missing parent. */
export function nextOutboxBatch(queue: Mutation[], skipped?: { has: (batch: string) => boolean }) {
  const waiting = queue.filter(item => !item.sent || item.cleanup?.length);
  for (const first of waiting) {
    if (first.held || skipped?.has(first.batch)) continue;
    const earlier = waiting.slice(0, waiting.indexOf(first)).filter(item => !item.sent || !skipped?.has(item.batch));
    if (earlier.length && !first.capture && !first.compensating) continue;
    const group = waiting.filter(item => item.batch === first.batch);
    if (earlier.some(item => group.some(change => references.some(field => change.row[field] != null && change.row[field] === item.row.id)))) continue;
    return group;
  }
  return [];
}

export function acknowledgeBatch(queue: Mutation[], batch: string) {
  return queue.flatMap(item => {
    if (item.batch !== batch) return [item];
    if (item.capture && !item.undoClosed || item.cleanup?.length) return [{ ...item, sent: true, upload: undefined }];
    return [];
  });
}

export function closeCaptureUndo(queue: Mutation[], batch: string) {
  return queue.flatMap(item => item.batch !== batch || item.compensating ? [item] : item.sent ? [] : [{ ...item, undoClosed: true, undoText: undefined }]);
}

export function uncertainCaptureApply(item: Mutation) {
  // Older queues only recorded the first possible side effect.
  return item.applyUncertain ?? Boolean(item.attempted);
}

export function undoCapture(queue: Mutation[], batch: string, base: Snapshot, uuid: () => string) {
  const original = queue.filter(item => item.batch === batch && item.capture);
  if (!original.length || original.some(item => item.undoClosed)) return queue;
  return cancelCapture(queue, original, batch, base.attachments, uuid);
}

/** A committed Delete can remove a rejected local brief after its capture toast closes. */
export function cancelRejectedCapture(queue: Mutation[]) {
  for (const deletion of queue) {
    if (deletion.held || deletion.compensating || deletion.verb !== 'delete' || deletion.table !== 'briefs') continue;
    const parent = queue.find(item => item.capture && item.rejected && !item.sent && item.table === 'briefs' && item.row.id === deletion.row.id);
    if (parent) return cancelCapture(queue, [parent], deletion.id, [], () => deletion.id);
  }
  return queue;
}

function cancelCapture(queue: Mutation[], original: Mutation[], batch: string, attachments: Snapshot['attachments'], uuid: () => string) {
  const remaining = withoutChanges(queue, original);
  if (!original.some(item => item.attempted || item.sent)) return remaining;
  const removed = queue.filter(item => !remaining.includes(item));
  const briefIds = new Set(original.filter(item => item.table === 'briefs').map(item => item.row.id));
  const paths = new Set<string>();
  const uploads = new Map<string, NonNullable<Mutation['upload']>>();
  for (const item of removed) {
    if (item.upload) { paths.add(item.upload.path); uploads.set(item.upload.path, item.upload); }
    if (item.table === 'attachments' && typeof item.row.storage_path === 'string') paths.add(item.row.storage_path);
  }
  for (const file of attachments) if (briefIds.has(file.brief_id)) paths.add(file.storage_path);
  const applyUncertain = original.some(item => !item.sent && uncertainCaptureApply(item));
  const deletes: Mutation[] = original.filter(item => item.table === 'briefs').map(({ row: { id, user_id } }) =>
    ({ id: uuid(), batch, key: 'id', table: 'briefs', verb: 'delete', row: { id, user_id }, compensating: true, applyUncertain }));
  if (deletes[0]) deletes[0].cleanup = [...paths];
  const next = queue.filter(item => remaining.includes(item));
  const index = queue.slice(0, queue.indexOf(original[0]!)).filter(item => remaining.includes(item)).length;
  next.splice(index, 0, ...deletes);
  // A shared picture can belong to a sibling whose attachment had no upload of its own.
  return next.map(item => {
    if (!item.capture || item.sent || item.table !== 'attachments' || typeof item.row.storage_path !== 'string') return item;
    const path = item.row.storage_path;
    const upload = uploads.get(path);
    if (!upload) return item;
    uploads.delete(path);
    return item.upload ? item : { ...item, upload };
  });
}

export function visibleMutations(queue: Mutation[]) { return queue.filter(item => !item.sent); }
export function pendingMutations(queue: Mutation[]) { return queue.filter(item => !item.sent || item.cleanup?.length); }
