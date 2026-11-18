import { useCallback, useEffect, useRef, useState, type SetStateAction } from 'react';
import { durableStorage as AsyncStorage } from '../../lib/durableStorage';
import { useData } from './DataProvider';
import { editDraft, hydrateDraft, parseDraft } from './draftState';
import { DraftStorage } from './draftStorage';
import { useUI } from '../../ui/UIProvider';

const drafts = new DraftStorage(AsyncStorage);

export function useDraft<T>(name: string, initial: T) {
  const { userId } = useData(); const key = `brief:${userId}:draft:${name}`;
  const { toast } = useUI(); const [reload, setReload] = useState(0);
  const [schema, setSchema] = useState(() => initial);
  const [record, setRecord] = useState({ key, value: initial, ready: false, edited: false });
  const latest = useRef(record);
  // A route can reuse this component with a new project/chat ID.
  if (record.key !== key) {
    setSchema(initial);
    setRecord({ key, value: initial, ready: false, edited: false });
  }
  const saveValue = useCallback((value: T) => {
    const serialized = JSON.stringify(value);
    const save = (retry = false) => { void (retry ? drafts.retry(key, serialized) : drafts.write(key, serialized)).catch(() => toast({ text: 'could not save this draft', tone: 'error', scope: userId, retry: () => save(true) })); };
    save();
  }, [key, toast, userId]);
  useEffect(() => {
    let active = true;
    if (latest.current.key !== key) latest.current = { key, value: schema, ready: false, edited: false };
    void drafts.read(key).then(saved => {
      if (saved) parseDraft(schema, saved);
      if (!active) return;
      const saveEarlyEdit = !latest.current.ready && latest.current.edited;
      latest.current = hydrateDraft(latest.current, key, saved);
      setRecord(latest.current);
      if (saveEarlyEdit) saveValue(latest.current.value);
    }).catch(() => { if (active) toast({ text: 'could not restore this draft', tone: 'error', scope: userId, retry: () => setReload(value => value + 1) }); });
    return () => { active = false; };
  }, [key, reload, toast, userId, schema, saveValue]);
  const setValue = useCallback((update: SetStateAction<T>) => {
    if (latest.current.key !== key) return;
    latest.current = editDraft(latest.current, key, update);
    setRecord(latest.current);
    if (latest.current.ready) saveValue(latest.current.value);
  }, [key, saveValue]);
  const complete = useCallback(async (update: (current: T) => T) => {
    if (latest.current.key === key) {
      latest.current = editDraft(latest.current, key, update);
      setRecord(latest.current);
    }
    const transform = (saved: string | null) => JSON.stringify(update(saved ? parseDraft(schema, saved) : schema));
    const failed = () => toast({ text: 'could not save this draft', tone: 'error', scope: userId, retry: () => { void drafts.update(key, transform, true).catch(failed); } });
    try { await drafts.update(key, transform); return true; } catch { failed(); return false; }
  }, [key, schema, toast, userId]);
  return [record.value, setValue, record.key === key && record.ready, complete] as const;
}
