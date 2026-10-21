import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { durableStorage as AsyncStorage } from '../../lib/durableStorage';
import * as Crypto from 'expo-crypto';
import * as Network from 'expo-network';
import { AppState } from 'react-native';
import { supabase, assertResult } from '../../lib/supabase';
import type { Shelf, Folder, Project, Brief, Line, Question, Doc, PC, Chat, Message, Approval, Attachment, Settings } from '../../lib/model';

export type Snapshot = { shelves: Shelf[]; folders: Folder[]; projects: Project[]; briefs: Brief[]; brief_lines: Line[]; questions: Question[]; brief_docs: Doc[]; pcs: PC[]; chats: Chat[]; chat_messages: Message[]; approvals: Approval[]; attachments: Attachment[]; user_settings: Settings[]; recipes: Row[]; rules: Row[]; trusted_folders: Row[]; profiles: Row[]; brief_history: Row[]; chat_briefs: Row[] };
export type Row = Record<string, unknown>;
export type Table = keyof Snapshot;
export type Change = { table: Table; verb: 'upsert' | 'update' | 'delete'; key?: string; row: Row; upload?: { base64: string; path: string; mime: string } };
export type Mutation = Change & { id: string; batch: string; key: string };
const tables: Table[] = ['shelves','folders','projects','briefs','brief_lines','questions','brief_docs','pcs','chats','chat_messages','approvals','attachments','user_settings','recipes','rules','trusted_folders','profiles','brief_history','chat_briefs'];
const empty = Object.fromEntries(tables.map(t => [t, []])) as unknown as Snapshot;
function overlay(base: Snapshot, pending: Mutation[]) {
  const next = { ...base };
  for (const m of pending) {
    const rows = next[m.table] as unknown as Row[];
    const index = rows.findIndex(r => r[m.key] === m.row[m.key]);
    next[m.table] = (m.verb === 'delete' ? rows.filter((_, i) => i !== index) : index < 0 ? [...rows, m.row] : rows.map((r, i) => i === index ? { ...r, ...m.row } : r)) as never;
  }
  return next;
}
async function fetchTable(table: Table) {
  const rows: Row[] = [];
  for (let page = 0; ; page++) {
    let query = supabase.from(table).select('*').order(table === 'user_settings' ? 'user_id' : table === 'chat_briefs' ? 'chat_id' : 'id');
    if (table === 'pcs') query = query.not('paired_at', 'is', null);
    const data = assertResult(await query.range(page * 500, page * 500 + 499)) as Row[];
    rows.push(...data); if (data.length < 500) return rows;
  }
}
type Context = { data: Snapshot; userId: string; ready: boolean; syncing: boolean; pending: number; error: string | null; mutate: (table: Table, verb: Mutation['verb'], row: Row, key?: string) => Promise<void>; transact: (changes: Change[]) => Promise<void>; refresh: () => Promise<void>; retry: () => void };
const DataContext = createContext<Context | null>(null);
export function DataProvider({ userId, children }: { userId: string; children: ReactNode }) {
  const [base, setBase] = useState<Snapshot>(empty);
  const [queue, setQueue] = useState<Mutation[]>([]);
  const [ready, setReady] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pending = useRef<Mutation[]>([]);
  const active = useRef(true);
  const busy = useRef(false);
  const generation = useRef(0);
  const cacheKey = `brief:${userId}:cache`;
  const queueKey = `brief:${userId}:outbox`;
  const writeLock = useRef<Promise<void>>(Promise.resolve());
  const persistQueue = useCallback((next: Mutation[]) => {
    pending.current = next; setQueue(next);
    writeLock.current = writeLock.current.catch(() => {}).then(() => AsyncStorage.setItem(queueKey, JSON.stringify(next)));
    return writeLock.current;
  }, [queueKey]);
  const refresh = useCallback(async () => {
    const request = ++generation.current;
    const values = await Promise.all(tables.map(fetchTable));
    const next = Object.fromEntries(tables.map((t, i) => [t, values[i]])) as Snapshot;
    if (active.current && request === generation.current) { setBase(next); await AsyncStorage.setItem(cacheKey, JSON.stringify(next)); setError(null); }
  }, [cacheKey]);
  const flush = useCallback(async () => {
    if (busy.current || !active.current) return;
    busy.current = true; setSyncing(true);
    try {
      const network = await Network.getNetworkStateAsync();
      if (network.isConnected === false || network.isInternetReachable === false) throw new Error('offline · drops wait on this phone');
      while (pending.current.length && active.current) {
        const m = pending.current[0]!;
        const group = pending.current.filter(item => item.batch === m.batch);
        for (const change of group) if (change.upload) {
          const bytes = Uint8Array.from(atob(change.upload.base64), c => c.charCodeAt(0));
          assertResult(await supabase.storage.from('brief-files').upload(change.upload.path, bytes, { contentType: change.upload.mime, upsert: true }));
        }
        assertResult(await supabase.rpc('apply_changes', { p_changes: group.map(({ upload, ...change }) => change) }));
        setBase(old => overlay(old, group));
        await persistQueue(pending.current.filter(item => item.batch !== m.batch));
      }
      await refresh();
    } catch (err) { if (active.current) setError(err instanceof Error ? err.message : String(err)); }
    finally { busy.current = false; if (active.current) setSyncing(false); }
  }, [persistQueue, refresh]);
  const transact = useCallback(async (changes: Change[]) => {
    const batch = Crypto.randomUUID();
    const mutations = changes.map(change => ({ ...change, id: Crypto.randomUUID(), batch, key: change.key ?? 'id', row: change.verb === 'upsert' ? { user_id: userId, ...change.row } : change.row }));
    await persistQueue([...pending.current, ...mutations]);
    void flush();
  }, [userId, persistQueue, flush]);
  const mutate = useCallback((table: Table, verb: Mutation['verb'], row: Row, key = 'id') => transact([{ table, verb, row, key }]), [transact]);
  useEffect(() => {
    active.current = true;
    void (async () => {
      try {
        const [cached, stored] = await Promise.all([AsyncStorage.getItem(cacheKey), AsyncStorage.getItem(queueKey)]);
        if (!active.current) return;
        if (cached) setBase(JSON.parse(cached));
        pending.current = stored ? JSON.parse(stored) : []; setQueue(pending.current); setReady(true);
        await flush();
      } catch (err) { if (active.current) { setReady(true); setError(String(err)); } }
    })();
    let refreshTimer: ReturnType<typeof setTimeout>;
    const channel = supabase.channel(`brief:${userId}`).on('postgres_changes', { event: '*', schema: 'public' }, () => { clearTimeout(refreshTimer); refreshTimer = setTimeout(() => { void refresh().catch(err => setError(String(err))); }, 180); }).subscribe();
    const subscription = AppState.addEventListener('change', state => { if (state === 'active') void flush(); });
    const network = Network.addNetworkStateListener(state => { if (state.isConnected) void flush(); });
    const timer = setInterval(() => { void flush(); }, 30000);
    return () => { active.current = false; clearInterval(timer); clearTimeout(refreshTimer); subscription.remove(); network.remove(); void supabase.removeChannel(channel); };
  }, [userId, cacheKey, queueKey, flush, refresh]);
  const retry = useCallback(() => { void flush(); }, [flush]);
  return <DataContext.Provider value={{ data: overlay(base, queue), userId, ready, syncing, pending: queue.length, error, mutate, transact, refresh, retry }}>{children}</DataContext.Provider>;
}
export function useData() { const data = useContext(DataContext); if (!data) throw new Error('DataProvider missing'); return data; }
