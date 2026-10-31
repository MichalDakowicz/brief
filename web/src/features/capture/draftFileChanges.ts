export type DraftEntry<T> = { id: string; revision: string; value: T };
export type DraftFileRecord<T> = { version: 1; entries: DraftEntry<T>[] };
export type DraftFileChange<T> =
  | { type: 'add'; entry: DraftEntry<T> }
  | { type: 'remove'; id: string; revision: string }
  | { type: 'replace'; id: string; revision: string; entry: DraftEntry<T> };

export class DraftFileConflict extends Error {
  constructor() {
    super('this attachment changed in another view · reopen it and try again');
  }
}

export function readDraftFileRecord<T>(saved: unknown, decode?: (values: unknown) => T[]): DraftFileRecord<T> {
  if (saved === undefined) return { version: 1, entries: [] };
  if (Array.isArray(saved)) {
    const values = decode ? decode(saved) : (saved as T[]);
    return {
      version: 1,
      entries: values.map((value, index) => ({ id: 'legacy:' + index, revision: 'legacy', value })),
    };
  }
  const record = saved as DraftFileRecord<T>;
  if (
    !record ||
    record.version !== 1 ||
    !Array.isArray(record.entries) ||
    record.entries.some((entry) => !entry || typeof entry.id !== 'string' || typeof entry.revision !== 'string') ||
    new Set(record.entries.map((entry) => entry.id)).size !== record.entries.length
  )
    throw new Error('attached draft files could not be restored');
  const values = decode
    ? decode(record.entries.map((entry) => entry.value))
    : record.entries.map((entry) => entry.value);
  return { version: 1, entries: record.entries.map((entry, index) => ({ ...entry, value: values[index] })) };
}

// Missing removals are already applied. Replacing a removed/changed picture
// must never resurrect it or silently discard another tab's crop.
export function applyDraftFileChanges<T>(entries: DraftEntry<T>[], changes: DraftFileChange<T>[], strict = true) {
  const next = [...entries];
  for (const change of changes) {
    if (change.type === 'add') {
      if (!next.some((entry) => entry.id === change.entry.id)) next.push(change.entry);
      continue;
    }
    const index = next.findIndex((entry) => entry.id === change.id);
    if (index < 0 && change.type === 'remove') continue;
    if (index < 0 || next[index].revision !== change.revision) {
      if (strict) throw new DraftFileConflict();
      continue;
    }
    if (change.type === 'remove') next.splice(index, 1);
    else next[index] = change.entry;
  }
  return next;
}
