import { useCallback, useMemo, useSyncExternalStore } from 'react';
import { writeLocal } from './storage';
export function useDraft<T>(key: string, fallback: T) {
  const subscribe = useCallback(
    (changed: () => void) => {
      const listener = (event: StorageEvent) => {
        if (event.key === key || event.key === null) changed();
      };
      window.addEventListener('storage', listener);
      return () => window.removeEventListener('storage', listener);
    },
    [key],
  );
  const getSnapshot = useCallback(() => {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }, [key]);
  const raw = useSyncExternalStore(subscribe, getSnapshot, () => null);
  const value = useMemo(() => {
    try {
      return raw ? (JSON.parse(raw) as T) : fallback;
    } catch {
      return fallback;
    }
  }, [raw, fallback]);
  const setValue = useCallback(
    (next: T) => {
      writeLocal(key, next);
      window.dispatchEvent(new StorageEvent('storage', { key, newValue: JSON.stringify(next) }));
    },
    [key],
  );
  return [value, setValue] as const;
}
