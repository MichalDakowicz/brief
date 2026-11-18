import type { Mutation } from './DataProvider';
import type { DurableOutbox } from './durableOutbox';
import { acknowledgeBatch, cancelRejectedCapture, nextOutboxBatch, pendingMutations, uncertainCaptureApply } from './captureOutbox';

export class RejectedChangesError extends Error {}

type Operations = {
  active: () => boolean;
  upload: (mutation: Mutation) => Promise<void>;
  apply: (mutations: Mutation[]) => Promise<void>;
  acknowledge: (mutations: Mutation[]) => Promise<void>;
  cleanup: (paths: string[]) => Promise<void>;
};

async function applyUndo(group: Mutation[], operations: Operations) {
  // The insert and delete share a transaction, so they can wait on an earlier
  // insert of this ID without needing the original children or project.
  const chunkSize = group.some(item => item.applyUncertain) ? 50 : 100;
  for (let start = 0; start < group.length && operations.active(); start += chunkSize) {
    const changes = group.slice(start, start + chunkSize).flatMap(item => item.applyUncertain
      ? [{ ...item, verb: 'upsert' as const, row: { ...item.row, text: '.' } }, item]
      : [item]);
    await operations.apply(changes);
  }
}

export async function flushOutbox(outbox: DurableOutbox, operations: Operations) {
  const failed = new Map<string, unknown>();
  while (operations.active()) {
    await outbox.settled();
    if (!operations.active()) return;
    if (cancelRejectedCapture(outbox.items) !== outbox.items) {
      await outbox.change(cancelRejectedCapture);
      continue;
    }
    const group = nextOutboxBatch(outbox.items, failed);
    if (!group.length) {
      const pendingFailure = pendingMutations(outbox.items).find(item => failed.has(item.batch));
      if (pendingFailure) throw failed.get(pendingFailure.batch);
      return;
    }
    const batch = group[0]!.batch;
    if (!group.every(item => item.sent)) {
      if (group[0]!.capture) {
        try {
          await applyCapture(outbox, operations, batch);
        } catch (error) {
          if (!(error instanceof RejectedChangesError)) throw error;
          failed.set(batch, error);
          continue;
        }
      } else {
        for (const mutation of group) {
          if (!operations.active()) return;
          if (mutation.upload) await operations.upload(mutation);
        }
        if (!operations.active()) return;
        if (group[0]!.compensating) await applyUndo(group, operations);
        else await operations.apply(group);
        if (!operations.active()) return;
        await operations.acknowledge(group);
        if (!operations.active()) return;
        await outbox.change(items => acknowledgeBatch(items, batch));
      }
    }
    const cleanup = [...new Set(group.flatMap(item => item.cleanup ?? []))];
    if (cleanup.length) {
      if (!operations.active()) return;
      try {
        await operations.cleanup(cleanup);
      } catch (error) {
        failed.set(batch, error);
        continue;
      }
      if (!operations.active()) return;
      await outbox.change(items => items.filter(item => item.batch !== batch));
    }
  }
}

async function applyCapture(outbox: DurableOutbox, operations: Operations, batch: string) {
  const inBatch = (item: Mutation) => item.batch === batch && item.capture;
  const currentGroup = () => outbox.items.filter(inBatch);
  const cancelled = () => !currentGroup().length;
  const previouslyUncertain = currentGroup().some(uncertainCaptureApply);
  const mark = (applyUncertain: boolean) => outbox.change(items => items.map(item =>
    inBatch(item) ? { ...item, attempted: true, applyUncertain } : item));

  await mark(previouslyUncertain);
  if (!operations.active() || cancelled()) return;
  for (const mutation of currentGroup()) {
    if (!mutation.upload) continue;
    try {
      await operations.upload(mutation);
    } catch (error) {
      await outbox.settled();
      if (!operations.active() || cancelled()) return;
      throw error;
    }
    await outbox.settled();
    if (!operations.active() || cancelled()) return;
  }

  await mark(true);
  const group = currentGroup();
  if (!operations.active() || !group.length) return;
  try {
    await operations.apply(group);
  } catch (error) {
    if (!operations.active()) return;
    if (error instanceof RejectedChangesError) await outbox.change(items => items.map(item => item.batch !== batch ? item :
      { ...item, rejected: item.capture ? true : undefined, applyUncertain: previouslyUncertain }));
    await outbox.settled();
    if (!operations.active() || cancelled()) return;
    throw error;
  }
  if (!operations.active()) return;
  if (!previouslyUncertain) await resolveFirstApply();
  if (!operations.active() || cancelled()) return;
  await operations.acknowledge(group);
  if (!operations.active()) return;
  await outbox.change(items => items.some(inBatch) ? acknowledgeBatch(items, batch) : items);

  function resolveFirstApply() {
    return outbox.change(items => items.map(item => item.batch === batch ? { ...item, applyUncertain: false } : item));
  }
}
