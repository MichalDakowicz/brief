import {
  applyDraftFileChanges,
  DraftFileConflict,
  readDraftFileRecord,
  type DraftEntry,
  type DraftFileChange,
  type DraftFileRecord,
} from './draftFileChanges.ts';

type Snapshot<T> = { files: T[]; ready: boolean; error: unknown; unhandledError: unknown };
type Ports<T> = {
  read: () => Promise<unknown>;
  update: (apply: (saved: unknown) => DraftFileRecord<T>) => Promise<DraftFileRecord<T>>;
  decode?: (values: unknown) => T[];
  changed?: () => void;
  id?: () => string;
};
type Batch<T> = { changes: DraftFileChange<T>[]; handled?: boolean };

export function createDraftFiles<T extends object = File>(initial: T[], ports: Ports<T>) {
  const id = ports.id ?? (() => crypto.randomUUID()),
    known = new WeakMap<T, DraftEntry<T>>(),
    listeners = new Set<() => void>(),
    read = (saved: unknown) => readDraftFileRecord(saved, ports.decode);
  let base: DraftEntry<T>[] = [],
    pending: Batch<T>[] = [],
    snapshot: Snapshot<T> = { files: initial, ready: false, error: null, unhandledError: null },
    loading: Promise<void> | undefined,
    writes = Promise.resolve(),
    readVersion = 0;
  const entry = (value: T): DraftEntry<T> => ({ id: id(), revision: id(), value });
  const first = initial.map(entry);
  first.forEach((item) => known.set(item.value, item));
  if (first.length) pending.push({ changes: first.map((item) => ({ type: 'add', entry: item })) });
  const visible = () => pending.reduce((items, batch) => applyDraftFileChanges(items, batch.changes, false), base);
  const publish = (error: unknown = snapshot.error, unhandledError: unknown = snapshot.unhandledError) => {
    const items = visible();
    items.forEach((item) => known.set(item.value, item));
    snapshot = { ...snapshot, files: items.map((item) => item.value), error, unhandledError };
    listeners.forEach((listener) => listener());
  };
  const flush = () => {
    const operation = writes.then(async () => {
      if (!snapshot.ready || !pending.length) return;
      while (pending.length) {
        const batch = pending[0];
        ++readVersion;
        try {
          const saved = await ports.update((stored) => ({
            version: 1,
            entries: applyDraftFileChanges(read(stored).entries, batch.changes),
          }));
          base = saved.entries;
          pending = pending.filter((item) => item !== batch);
          publish(null, null);
          ports.changed?.();
        } catch (error) {
          // A conflict must not replay later as an implicit overwrite. Storage
          // failures retain optimistic edits for explicit retry.
          if (error instanceof DraftFileConflict) {
            pending = pending.filter((item) => item !== batch);
            try {
              base = read(await ports.read()).entries;
            } catch {
              /* Preserve the conflict. */
            }
          }
          publish(error, batch.handled ? null : error);
          throw error;
        }
      }
    });
    writes = operation.catch(() => {});
    return operation;
  };
  const enqueue = (changes: DraftFileChange<T>[], handled = false) => {
    if (!changes.length) return Promise.resolve();
    pending.push({ changes, handled });
    publish();
    return snapshot.ready ? flush() : Promise.resolve();
  };
  const restore = () => {
    if (snapshot.ready) return flush();
    if (loading) return loading;
    loading = ports
      .read()
      .then((saved) => {
        base = read(saved).entries;
        snapshot = { ...snapshot, ready: true };
        publish(null, null);
        if (pending.length) void flush().catch(() => {});
      })
      .catch((error: unknown) => {
        publish(error, error);
        loading = undefined;
      });
    return loading;
  };
  const refresh = async () => {
    if (!snapshot.ready) return restore();
    const version = ++readVersion;
    await writes;
    try {
      const saved = await ports.read();
      if (version !== readVersion) return;
      base = read(saved).entries;
      publish();
    } catch (error) {
      publish(error, error);
    }
  };
  return {
    snapshot: () => snapshot,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    restore,
    refresh,
    set: (update: T[] | ((files: T[]) => T[])) => {
      const next = typeof update === 'function' ? update(snapshot.files) : update,
        before = visible(),
        after = next.map((value) => known.get(value) ?? entry(value)),
        changes: DraftFileChange<T>[] = [];
      for (const item of before)
        if (!after.some((value) => value.id === item.id))
          changes.push({ type: 'remove', id: item.id, revision: item.revision });
      for (const item of after)
        if (!before.some((value) => value.id === item.id)) changes.push({ type: 'add', entry: item });
      void enqueue(changes).catch(() => {});
    },
    replace: async (previous: T, value: T) => {
      const old = known.get(previous);
      if (!old) throw new DraftFileConflict();
      await enqueue(
        [{ type: 'replace', id: old.id, revision: old.revision, entry: { ...old, revision: id(), value } }],
        true,
      );
    },
    remove: async (values: T[]) => {
      const changes = values.flatMap((value): DraftFileChange<T>[] => {
        const old = known.get(value);
        return old ? [{ type: 'remove', id: old.id, revision: old.revision }] : [];
      });
      await enqueue(changes, true);
    },
    matches: async (values: T[]) => {
      await writes;
      const saved = read(await ports.read()).entries,
        expected = values.map((value) => known.get(value));
      return (
        saved.length === expected.length &&
        expected.every(
          (entry) => entry && saved.some((item) => item.id === entry.id && item.revision === entry.revision),
        )
      );
    },
    settled: async () => {
      await writes;
      if (snapshot.error) throw snapshot.error;
    },
  };
}
