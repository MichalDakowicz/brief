import { useEffect, useState } from 'react';
import { durableStorage as AsyncStorage } from '../../lib/durableStorage';
import { useData } from './DataProvider';

export function useDraft<T>(name: string, initial: T) {
  const { userId } = useData(); const key = `brief:${userId}:draft:${name}`;
  const [value, setValue] = useState(initial); const [ready, setReady] = useState(false);
  useEffect(() => { let active = true; void AsyncStorage.getItem(key).then(saved => { if (active) { if (saved) setValue(JSON.parse(saved)); setReady(true); } }); return () => { active = false; }; }, [key]);
  useEffect(() => { if (ready) void AsyncStorage.setItem(key, JSON.stringify(value)); }, [key, value, ready]);
  return [value, setValue, ready] as const;
}
