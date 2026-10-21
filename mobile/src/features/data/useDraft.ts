import { useCallback, useEffect, useState, type SetStateAction } from 'react';
import { durableStorage as AsyncStorage } from '../../lib/durableStorage';
import { useData } from './DataProvider';
import { editDraft, hydrateDraft } from './draftState';

export function useDraft<T>(name: string, initial: T) {
  const { userId } = useData(); const key = `brief:${userId}:draft:${name}`;
  const [record, setRecord] = useState({ key, value: initial, ready: false, edited: false });
  // A route can reuse this component with a new project/chat ID.
  if (record.key !== key) setRecord({ key, value: initial, ready: false, edited: false });
  const setValue = useCallback((update: SetStateAction<T>) => setRecord(old => editDraft(old, key, update)), [key]);
  useEffect(() => {
    let active = true;
    void AsyncStorage.getItem(key).then(saved => {
      if (active) setRecord(old => hydrateDraft(old, key, saved));
    });
    return () => { active = false; };
  }, [key]);
  useEffect(() => { if (record.key === key && record.ready) void AsyncStorage.setItem(key, JSON.stringify(record.value)); }, [key, record]);
  return [record.value, setValue, record.key === key && record.ready] as const;
}
