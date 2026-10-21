export type DraftRecord<T> = { key: string; value: T; ready: boolean; edited: boolean };
export function editDraft<T>(old: DraftRecord<T>, key: string, update: T | ((previous: T) => T)): DraftRecord<T> {
  if (old.key !== key) return old;
  return { ...old, edited: true, value: typeof update === 'function' ? (update as (previous: T) => T)(old.value) : update };
}
export function hydrateDraft<T>(old: DraftRecord<T>, key: string, saved: string | null): DraftRecord<T> {
  if (old.key !== key) return old;
  return { ...old, ready: true, value: saved && !old.edited ? JSON.parse(saved) as T : old.value };
}
