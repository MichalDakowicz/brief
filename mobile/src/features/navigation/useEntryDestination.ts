import { useEffect, useRef, useState } from 'react';
import { useEntry } from './EntryProvider';
import { useNavigation } from './Navigation';
import { entryRoute } from './entryTarget';
import { useData } from '../data/DataProvider';
import { useUI } from '../../ui/UIProvider';

export function useEntryDestination(navigationReady: boolean) {
  const { pending, consume } = useEntry(); const { go, root } = useNavigation();
  const store = useData(); const { toast } = useUI(); const handling = useRef<string | null>(null);
  const [quick, setQuick] = useState(false);
  const [attempt, setAttempt] = useState(0); const mounted = useRef(false);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  useEffect(() => {
    if (!navigationReady || !store.ready || !pending || handling.current === pending.key) return;
    if (pending.userId && pending.userId !== store.userId) return;
    const route = entryRoute(pending.target, store.data.questions);
    if (!route && (store.syncing || store.error || store.syncedAt === null)) return;
    handling.current = pending.key;
    void (async () => {
      try {
        await consume(pending.key);
        if (!mounted.current) return;
        setQuick(false);
        if (!route) { toast({ text: 'this question is gone', tone: 'waiting' }); return; }
        if (pending.target.type === 'capture') { root({ screen: 'dump' }); setQuick(true); }
        else if (route.screen === 'inbox') root(route);
        else go(route);
      } catch { handling.current = null; if (mounted.current) toast({ text: 'could not open this link', tone: 'error', retry: () => setAttempt(value => value + 1) }); }
    })();
  }, [navigationReady, pending, consume, store.ready, store.userId, store.data.questions, store.syncing, store.error, store.syncedAt, go, root, toast, attempt]);
  return { quick, closeQuick: () => setQuick(false) };
}
