import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { useNativeIncoming } from './useNativeIncoming';
import { durableStorage as AsyncStorage } from '../../lib/durableStorage';
import * as Crypto from 'expo-crypto';
import { File } from 'expo-file-system';
import { useUI } from '../../ui/UIProvider';

type Share = { id: string; text: string; source?: string; mime?: string; base64?: string };
const Context = createContext<{ queue: Share[]; ready: boolean; incoming: boolean; remove: (id: string) => Promise<void> } | null>(null);
export function IncomingShares({ children }: { children: ReactNode }) {
  const incoming = useNativeIncoming(); const [queue, setQueue] = useState<Share[]>([]); const [ready, setReady] = useState(false); const seen = useRef(new Set<string>()); const { toast } = useUI();
  const pending = useRef<Share[]>([]);
  useEffect(() => { let active = true; void AsyncStorage.getItem('brief:incoming-shares').then(saved => { const value = saved ? JSON.parse(saved) as Share[] : []; if (active) { pending.current = value; setQueue(value); } }).catch(err => { if (active) toast({ text: String(err), tone: 'error' }); }).finally(() => { if (active) setReady(true); }); return () => { active = false; }; }, [toast]);
  const payloads = incoming.sharedPayloads; const clear = incoming.clearSharedPayloads;
  useEffect(() => {
    if (!ready) return;
    if (!payloads.length) { seen.current.clear(); return; }
    void (async () => {
      const additions: Share[] = [];
      for (const payload of payloads) {
        const key = `${payload.shareType}:${payload.value}`; if (seen.current.has(key)) continue;
        if (pending.current.some(share => share.source === key)) { seen.current.add(key); continue; }
        if (pending.current.length + additions.length >= 10) break;
        const share: Share = { id: Crypto.randomUUID(), text: payload.value, source: key };
        if (payload.shareType === 'image') {
          share.base64 = await new File(payload.value).base64(); share.mime = payload.mimeType ?? 'image/jpeg'; share.text = '';
        }
        additions.push(share); seen.current.add(key);
      }
      const next = [...pending.current, ...additions];
      await AsyncStorage.setItem('brief:incoming-shares', JSON.stringify(next)); pending.current = next; setQueue(next);
      if (!payloads.every(payload => seen.current.has(`${payload.shareType}:${payload.value}`))) toast({ text: 'ten shares are waiting · file these, then share the rest', tone: 'waiting' });
      clear();
    })().catch(err => toast({ text: String(err), tone: 'error' }));
  }, [payloads, clear, ready, queue.length, toast]);
  const remove = async (id: string) => { const next = pending.current.filter(s => s.id !== id); await AsyncStorage.setItem('brief:incoming-shares', JSON.stringify(next)); pending.current = next; setQueue(next); };
  return <Context.Provider value={{ queue, ready: ready && !incoming.isResolving, incoming: !!queue.length || !!payloads.length, remove }}>{children}</Context.Provider>;
}
export function useShares() { const shares = useContext(Context); if (!shares) throw new Error('IncomingShares missing'); return shares; }
