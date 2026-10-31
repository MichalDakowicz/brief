import { useCallback, useEffect, useState, type SetStateAction } from 'react';
import { durableStorage as AsyncStorage } from '../../lib/durableStorage';
import { useData } from './DataProvider';
import { editDraft, hydrateDraft, parseDraft } from './draftState';
import { DraftStorage } from './draftStorage';
import { useUI } from '../../ui/UIProvider';

const drafts = new DraftStorage(AsyncStorage);

export function useDraft<T>(name: string, initial: T) {
  const { userId } = useData(); const key = `brief:${userId}:draft:${name}`;
  const { toast } = useUI(); const [reload, setReload] = useState(0);
  const [schema] = useState(() => initial);
  const [record, setRecord] = useState({ key, value: initial, ready: false, edited: false });
  // A route can reuse this component with a new project/chat ID.
  if (record.key !== key) setRecord({ key, value: initial, ready: false, edited: false });
  const setValue = useCallback((update: SetStateAction<T>) => setRecord(old => editDraft(old, key, update)), [key]);
  useEffect(() => {
    let active = true;
    void drafts.read(key).then(saved => {
      if (saved) parseDraft(schema, saved);
      if (active) setRecord(old => hydrateDraft(old, key, saved));
    }).catch(() => { if (active) toast({ text: 'could not restore this draft', tone: 'error', scope: userId, retry: () => setReload(value => value + 1) }); });
    return () => { active = false; };
  }, [key, reload, toast, userId, schema]);
  useEffect(() => {
    if (record.key === key && record.ready) {
      const value = JSON.stringify(record.value);
      const save = (retry = false) => { void (retry ? drafts.retry(key, value) : drafts.write(key, value)).catch(() => toast({ text: 'could not save this draft', tone: 'error', scope: userId, retry: () => save(true) })); };
      save();
    }
  }, [key, record, toast, userId]);
  return [record.value, setValue, record.key === key && record.ready] as const;
}
