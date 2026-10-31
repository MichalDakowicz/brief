import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { durableStorage as AsyncStorage } from '../../lib/durableStorage';
import * as Crypto from 'expo-crypto';
import * as Network from 'expo-network';
import { AppState } from 'react-native';
import { supabase, assertResult } from '../../lib/supabase';
import type { Shelf, Folder, Project, Brief, Line, Question, Doc, PC, Chat, Message, Approval, Attachment, Settings } from '../../lib/model';
import { overlay } from './overlay';
import { useUI } from '../../ui/UIProvider';
import { tokenClockRetry } from '../../lib/tokenClockRetry';
import { undoBatch } from './undoBatch';
import { acknowledgeChanges } from './acknowledgeChanges';

export type Snapshot = { shelves: Shelf[]; folders: Folder[]; projects: Project[]; briefs: Brief[]; brief_lines: Line[]; questions: Question[]; brief_docs: Doc[]; pcs: PC[]; chats: Chat[]; chat_messages: Message[]; approvals: Approval[]; attachments: Attachment[]; user_settings: Settings[]; recipes: Row[]; rules: Row[]; trusted_folders: Row[]; profiles: Row[]; brief_history: Row[]; chat_briefs: Row[] };
export type Row = Record<string, unknown>;
export type Table = keyof Snapshot;
export type Change = { table: Table; verb: 'upsert' | 'update' | 'delete'; key?: string; row: Row; upload?: { base64: string; path: string; mime: string } };
export type Mutation = Change & { id: string; batch: string; key: string; held?: boolean; undoText?: string };
const tables: Table[] = ['shelves','folders','projects','briefs','brief_lines','questions','brief_docs','pcs','chats','chat_messages','approvals','attachments','user_settings','recipes','rules','trusted_folders','profiles','brief_history','chat_briefs'];
const empty = Object.fromEntries(tables.map(t => [t, []])) as unknown as Snapshot;
async function fetchTable(table: Table) {
  const rows: Row[] = [];
  for (let page = 0; ; page++) {
    let query = supabase.from(table).select('*').order(table === 'user_settings' ? 'user_id' : table === 'chat_briefs' ? 'chat_id' : 'id');
    if (table === 'pcs') query = query.not('paired_at', 'is', null);
    const data = assertResult(await tokenClockRetry(() => query.range(page * 500, page * 500 + 499))) as Row[];
    rows.push(...data); if (data.length < 500) return rows;
  }
}
type Context = { data: Snapshot; userId: string; ready: boolean; syncing: boolean; pending: number; pendingBriefIds: string[]; syncedAt: number | null; error: string | null; mutate: (table: Table, verb: Mutation['verb'], row: Row, key?: string) => Promise<void>; transact: (changes: Change[]) => Promise<void>; defer: (changes: Change[], text: string) => Promise<void>; refresh: () => Promise<void>; retry: () => void };
export const DataContext = createContext<Context | null>(null);
export function DataProvider({ userId, children }: { userId: string; children: ReactNode }) {
  const { toast, clearScope } = useUI();
  const [base, setBase] = useState<Snapshot>(empty);
  const cachedBase = useRef<Snapshot>(empty);
  const [queue, setQueue] = useState<Mutation[]>([]);
  const [ready, setReady] = useState(false);
  const [syncing, setSyncing] = useState(false); const [syncedAt, setSyncedAt] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const pending = useRef<Mutation[]>([]);
  const active = useRef(true);
  const busy = useRef(false);
  const rerun = useRef(false);
  const flushAgain = useRef<() => void>(() => {});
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
    if (active.current && request === generation.current) { await AsyncStorage.setItem(cacheKey, JSON.stringify(next)); cachedBase.current = next; setBase(next); const at = Date.now(); await AsyncStorage.setItem(`${cacheKey}:time`, String(at)); setSyncedAt(at); setError(null); }
  }, [cacheKey]);
  const flush = useCallback(async () => {
    if (!active.current) return;
    if (busy.current) { rerun.current = true; return; }
    busy.current = true; setSyncing(true);
    try {
      const network = await Network.getNetworkStateAsync();
      if (network.isConnected === false || network.isInternetReachable === false) throw new Error('offline · drops wait on this phone');
      while (pending.current.length && active.current) {
        const m = pending.current[0]!;
        if (m.held) break;
        const group = pending.current.filter(item => item.batch === m.batch);
        for (const change of group) if (change.upload) {
          const bytes = Uint8Array.from(atob(change.upload.base64), c => c.charCodeAt(0));
          assertResult(await supabase.storage.from('brief-files').upload(change.upload.path, bytes, { contentType: change.upload.mime, upsert: true }));
        }
        assertResult(await tokenClockRetry(() => supabase.rpc('apply_changes', { p_changes: group.map(({ upload, ...change }) => change) })));
        // Keep acknowledged rows durable before removing their replayable mutations.
        ++generation.current;
        const next = overlay(cachedBase.current, group);
        await acknowledgeChanges(next, value => AsyncStorage.setItem(cacheKey, JSON.stringify(value)), value => { cachedBase.current = value; setBase(value); }, () => persistQueue(pending.current.filter(item => item.batch !== m.batch)));
      }
      await refresh();
    } catch (err) { if (active.current) setError(err instanceof Error ? err.message : String(err)); }
    finally { busy.current = false; if (active.current) { setSyncing(false); if (rerun.current) { rerun.current = false; flushAgain.current(); } } }
  }, [cacheKey, persistQueue, refresh]);
  useEffect(() => { flushAgain.current = () => { void flush(); }; }, [flush]);
  const offerUndo = useCallback((batch: string, text: string) => {
    toast({ text, names: cachedBase.current.projects.map(project => project.name), icon: /archiv/.test(text) ? 'archive' : /removed|dropped/.test(text) ? 'drop' : 'projects', tone: 'undo', scope: userId, undo: () => {
      if (!active.current) return;
      void persistQueue(undoBatch(pending.current, batch)).then(() => { void flush(); }).catch(err => setError(String(err)));
    }, commit: () => {
      if (!active.current) return;
      void persistQueue(pending.current.map(m => m.batch === batch ? { ...m, held: false } : m)).then(() => { void flush(); }).catch(err => setError(String(err)));
    } });
  }, [toast, userId, persistQueue, flush]);
  const defer = useCallback(async (changes: Change[], text: string) => {
    const batch = Crypto.randomUUID();
    const mutations: Mutation[] = changes.map(change => ({ ...change, row: change.verb === 'upsert' ? { user_id: userId, ...change.row } : change.row, id: Crypto.randomUUID(), batch, key: change.key ?? 'id', held: true, undoText: text }));
    await persistQueue([...pending.current, ...mutations]);
    offerUndo(batch, text);
  }, [persistQueue, offerUndo, userId]);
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
        const [cached, stored, at] = await Promise.all([AsyncStorage.getItem(cacheKey), AsyncStorage.getItem(queueKey), AsyncStorage.getItem(`${cacheKey}:time`)]);
        if (!active.current) return;
        if (cached) { cachedBase.current = JSON.parse(cached); setBase(cachedBase.current); } if (at) setSyncedAt(Number(at));
        pending.current = stored ? JSON.parse(stored) : []; setQueue(pending.current); setReady(true);
        const held = new Map(pending.current.filter(m => m.held).map(m => [m.batch, m.undoText ?? 'removed']));
        for (const [batch, text] of held) offerUndo(batch, text);
        await flush();
      } catch (err) { if (active.current) { setReady(true); setError(String(err)); } }
    })();
    let refreshTimer: ReturnType<typeof setTimeout>;
    const channel = supabase.channel(`brief:${userId}`).on('postgres_changes', { event: '*', schema: 'public' }, () => { clearTimeout(refreshTimer); refreshTimer = setTimeout(() => { void refresh().catch(err => setError(String(err))); }, 180); }).subscribe();
    const subscription = AppState.addEventListener('change', state => { if (state === 'active') void flush(); });
    const network = Network.addNetworkStateListener(state => { if (state.isConnected) void flush(); });
    const timer = setInterval(() => { void flush(); }, 30000);
    return () => { active.current = false; clearScope(userId); clearInterval(timer); clearTimeout(refreshTimer); subscription.remove(); network.remove(); void supabase.removeChannel(channel); };
  }, [userId, cacheKey, queueKey, flush, refresh, offerUndo, clearScope]);
  const retry = useCallback(() => { void flush(); }, [flush]);
  return <DataContext.Provider value={{ data: overlay(base, queue), userId, ready, syncing, pending: queue.length, syncedAt, pendingBriefIds: [...new Set(queue.filter(change => !change.held).flatMap(change => change.table === 'briefs' ? [String(change.row.id)] : change.row.brief_id ? [String(change.row.brief_id)] : []))], error, mutate, transact, defer, refresh, retry }}>{children}</DataContext.Provider>;
}
export function useData() { const data = useContext(DataContext); if (!data) throw new Error('DataProvider missing'); return data; }
