export type DraftRecord<T> = { key: string; value: T; ready: boolean; edited: boolean };
export function editDraft<T>(old: DraftRecord<T>, key: string, update: T | ((previous: T) => T)): DraftRecord<T> {
  if (old.key !== key) return old;
  return { ...old, edited: true, value: typeof update === 'function' ? (update as (previous: T) => T)(old.value) : update };
}
export function hydrateDraft<T>(old: DraftRecord<T>, key: string, saved: string | null): DraftRecord<T> {
  if (old.key !== key) return old;
  return { ...old, ready: true, value: saved && !old.edited ? parseDraft(old.value, saved) : old.value };
}

export function parseDraft<T>(initial: T, saved: string): T {
  const parsed = JSON.parse(saved);
  if (parsed === null || typeof parsed !== typeof initial || Array.isArray(parsed) !== Array.isArray(initial)) throw new Error('saved draft is invalid');
  return typeof initial === 'object' && !Array.isArray(initial) ? { ...initial, ...parsed } : parsed;
}
