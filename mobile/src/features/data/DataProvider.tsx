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
import { DurableOutbox } from './durableOutbox';
import { closeCaptureUndo, pendingMutations, undoCapture, visibleMutations } from './captureOutbox';
import { flushOutbox, RejectedChangesError } from './flushOutbox';
import { OutboxWakeup } from './outboxWakeup';

export type Snapshot = { shelves: Shelf[]; folders: Folder[]; projects: Project[]; briefs: Brief[]; brief_lines: Line[]; questions: Question[]; brief_docs: Doc[]; pcs: PC[]; chats: Chat[]; chat_messages: Message[]; approvals: Approval[]; attachments: Attachment[]; user_settings: Settings[]; recipes: Row[]; rules: Row[]; trusted_folders: Row[]; profiles: Row[]; brief_history: Row[]; chat_briefs: Row[] };
export type Row = Record<string, unknown>;
export type Table = keyof Snapshot;
export type Change = { table: Table; verb: 'upsert' | 'update' | 'delete'; key?: string; row: Row; upload?: { base64: string; path: string; mime: string } };
export type Mutation = Change & { id: string; batch: string; key: string; held?: boolean; undoText?: string; capture?: boolean; compensating?: boolean; sent?: boolean; attempted?: boolean; applyUncertain?: boolean; rejected?: boolean; undoClosed?: boolean; cleanup?: string[] };
const tables: Table[] = ['shelves','folders','projects','briefs','brief_lines','questions','brief_docs','pcs','chats','chat_messages','approvals','attachments','user_settings','recipes','rules','trusted_folders','profiles','brief_history','chat_briefs'];
const empty = Object.fromEntries(tables.map(t => [t, []])) as unknown as Snapshot;
async function withDeadline<T>(read: Promise<T>, ms: number, expired: () => T): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([read, new Promise<T>((resolve, reject) => {
      timer = setTimeout(() => { try { resolve(expired()); } catch (error) { reject(error); } }, ms);
    })]);
  } finally {
    clearTimeout(timer);
  }
}

async function fetchTable(table: Table, signal: AbortSignal) {
  const rows: Row[] = [];
  for (let page = 0; ; page++) {
    let query = supabase.from(table).select('*').order(table === 'user_settings' ? 'user_id' : table === 'chat_briefs' ? 'chat_id' : 'id');
    if (table === 'pcs') query = query.not('paired_at', 'is', null);
    const data = assertResult(await tokenClockRetry(() => {
      if (signal.aborted) throw new Error('refresh cancelled');
      return query.range(page * 500, page * 500 + 499).abortSignal(signal);
    })) as Row[];
    rows.push(...data); if (data.length < 500) return rows;
  }
}
type Context = { data: Snapshot; userId: string; ready: boolean; syncing: boolean; pending: number; pendingBriefIds: string[]; syncedAt: number | null; error: string | null; mutate: (table: Table, verb: Mutation['verb'], row: Row, key?: string) => Promise<void>; transact: (changes: Change[]) => Promise<void>; defer: (changes: Change[], text: string, immediate?: boolean) => Promise<void>; refresh: () => Promise<void>; retry: () => void };
export const DataContext = createContext<Context | null>(null);
export function DataProvider({ userId, children }: { userId: string; children: ReactNode }) {
  const { toast, clearScope } = useUI();
  const [base, setBase] = useState<Snapshot>(empty); const cachedBase = useRef<Snapshot>(empty);
  const [queue, setQueue] = useState<Mutation[]>([]); const [ready, setReady] = useState(false);
  const [syncing, setSyncing] = useState(false); const [syncedAt, setSyncedAt] = useState<number | null>(null);
  const [writeError, setWriteError] = useState<string | null>(null);
  const [refreshError, setRefreshError] = useState<string | null>(null);
  const active = useRef(true);
  const lifecycle = useRef(0); const generation = useRef(0);
  const snapshotWrites = useRef<Promise<void>>(Promise.resolve());
  const refreshing = useRef<{ request: number; controller: AbortController; promise: Promise<boolean> } | null>(null);
  const trailingRefresh = useRef<Promise<boolean> | null>(null);
  const [wakeup] = useState(() => new OutboxWakeup());
  const cacheKey = `brief:${userId}:cache`; const queueKey = `brief:${userId}:outbox`;
  const [outbox] = useState(() => new DurableOutbox(items => AsyncStorage.setItem(queueKey, JSON.stringify(items)), setQueue));
  const writeSnapshot = useCallback((save: () => Promise<void>) => {
    const write = snapshotWrites.current.catch(() => {}).then(save);
    snapshotWrites.current = write;
    return write;
  }, []);
  const startRefresh = useCallback(() => {
    if (!active.current) return Promise.resolve(false);
    const previous = refreshing.current;
    if (previous?.request === generation.current) return previous.promise;
    previous?.controller.abort();
    const controller = new AbortController();
    const session = lifecycle.current; const request = ++generation.current;
    const current = () => active.current && session === lifecycle.current && request === generation.current;
    const promise = (async () => {
      let published = false;
      try {
        const values = await withDeadline(Promise.all(tables.map(table => fetchTable(table, controller.signal))), 20000, () => {
          controller.abort();
          throw new Error('sync refresh timed out');
        });
        const next = Object.fromEntries(tables.map((table, index) => [table, values[index]])) as Snapshot;
        await writeSnapshot(async () => {
          if (!current()) return;
          await AsyncStorage.setItem(cacheKey, JSON.stringify(next));
          if (!current()) return;
          cachedBase.current = next; setBase(next);
          const at = Date.now(); await AsyncStorage.setItem(`${cacheKey}:time`, String(at));
          if (current()) { setSyncedAt(at); setRefreshError(null); published = true; }
        });
      } catch (error) {
        if (current()) throw error;
      } finally {
        controller.abort();
        if (refreshing.current?.request === request) refreshing.current = null;
      }
      return published;
    })();
    refreshing.current = { request, controller, promise };
    return promise;
  }, [cacheKey, writeSnapshot]);
  const requestFreshSnapshot = useCallback(() => {
    if (trailingRefresh.current) return trailingRefresh.current;
    const previous = refreshing.current;
    if (!previous) return startRefresh();
    const session = lifecycle.current;
    ++generation.current;
    previous.controller.abort();
    const next = previous.promise.catch(() => {}).then(() => {
      if (trailingRefresh.current === next) trailingRefresh.current = null;
      if (active.current && session === lifecycle.current) return startRefresh();
      return false;
    });
    trailingRefresh.current = next;
    return next;
  }, [startRefresh]);
  const refresh = useCallback(async () => {
    if (!active.current) return;
    const session = lifecycle.current;
    let requested = requestFreshSnapshot();
    while (true) {
      const published = await requested;
      if (!active.current || session !== lifecycle.current) return;
      // A newer request may have superseded this read before it published.
      const latest = trailingRefresh.current ?? refreshing.current?.promise;
      if (latest && latest !== requested) requested = latest;
      else if (published) return;
      else requested = requestFreshSnapshot();
    }
  }, [requestFreshSnapshot]);
  const reportRefreshError = useCallback((error: unknown) => {
    if (active.current) setRefreshError(error instanceof Error ? error.message : String(error));
  }, []);
  const writeOutbox = useCallback(async () => {
    const session = lifecycle.current; const current = () => active.current && session === lifecycle.current;
    if (!current()) return false;
    setSyncing(true);
    try {
      const network = await withDeadline<Network.NetworkState | undefined>(Network.getNetworkStateAsync(), 2000, () => undefined);
      if (network?.isConnected === false || network?.isInternetReachable === false) throw new Error('offline · drops wait on this phone');
      await flushOutbox(outbox, {
        active: current,
        upload: async change => {
          const upload = change.upload!; const bytes = Uint8Array.from(atob(upload.base64), c => c.charCodeAt(0));
          assertResult(await supabase.storage.from('brief-files').upload(upload.path, bytes, { contentType: upload.mime, upsert: true }));
        },
        apply: async group => {
          const result = await tokenClockRetry(() => {
            if (!current()) throw new Error('account changed');
            return supabase.rpc('apply_changes', { p_changes: group.map(({ table, verb, key, row }) => ({ table, verb, key, row })) });
          });
          // These PostgreSQL errors confirm that the transaction was rolled back.
          if (result.error && /^(?:22\w{3}|23\w{3}|42\w{3}|P0001)$/.test(result.error.code)) throw new RejectedChangesError(result.error.message);
          assertResult(result);
        },
        acknowledge: async group => {
          ++generation.current;
          await writeSnapshot(async () => {
            if (!current()) return;
            const next = overlay(cachedBase.current, group);
            await AsyncStorage.setItem(cacheKey, JSON.stringify(next));
            if (current()) { cachedBase.current = next; setBase(next); }
          });
        },
        cleanup: async paths => {
          if (paths.some(path => !path.startsWith(`${userId}/`))) throw new Error('wrong account');
          for (let index = 0; index < paths.length && current(); index += 50) {
            const chunk = paths.slice(index, index + 50);
            const rows = assertResult(await supabase.from('attachments').select('storage_path').in('storage_path', chunk)) as { storage_path: string }[];
            const used = new Set([...rows.map(row => row.storage_path), ...outbox.items.filter(item => item.table === 'attachments' && item.verb !== 'delete').map(item => item.row.storage_path)]);
            const unused = chunk.filter(path => !used.has(path));
            if (current() && unused.length) assertResult(await supabase.storage.from('brief-files').remove(unused));
          }
        },
      });
      if (current()) setWriteError(null);
      return current();
    } catch (err) {
      if (current()) setWriteError(err instanceof Error ? err.message : String(err));
      return false;
    } finally { if (current()) setSyncing(false); }
  }, [cacheKey, outbox, userId, writeSnapshot]);
  const flush = useCallback(async () => {
    if (active.current) await wakeup.run(writeOutbox, () => { void (trailingRefresh.current ?? startRefresh()).catch(reportRefreshError); });
  }, [startRefresh, reportRefreshError, wakeup, writeOutbox]);
  const offerUndo = useCallback((batch: string, text: string, capture = false) => {
    const change = (undo: boolean) => {
      if (!active.current) return;
      void outbox.change(items => capture ? undo ? undoCapture(items, batch, cachedBase.current, Crypto.randomUUID) : closeCaptureUndo(items, batch) : undo ? undoBatch(items, batch) : items.map(m => m.batch === batch ? { ...m, held: false } : m)).then(() => { void flush(); }).catch(err => { if (active.current) setWriteError(String(err)); });
    };
    toast({ text, names: cachedBase.current.projects.map(project => project.name), icon: /archiv/.test(text) ? 'archive' : /removed|dropped/.test(text) ? 'drop' : 'projects', tone: 'undo', scope: userId, undo: () => change(true), commit: () => change(false) });
  }, [toast, userId, outbox, flush]);
  const defer = useCallback(async (changes: Change[], text: string, immediate = false) => {
    const batch = Crypto.randomUUID();
    const mutations: Mutation[] = changes.map(change => ({ ...change, row: change.verb === 'upsert' ? { ...change.row, user_id: userId } : change.row, id: Crypto.randomUUID(), batch, key: change.key ?? 'id', held: !immediate, capture: immediate, undoText: text }));
    await outbox.change(items => [...items, ...mutations]);
    if (!active.current) return;
    offerUndo(batch, text, immediate);
    if (immediate) void flush();
  }, [outbox, offerUndo, userId, flush]);
  const transact = useCallback(async (changes: Change[]) => {
    const batch = Crypto.randomUUID();
    const mutations = changes.map(change => ({ ...change, id: Crypto.randomUUID(), batch, key: change.key ?? 'id', row: change.verb === 'upsert' ? { ...change.row, user_id: userId } : change.row }));
    await outbox.change(items => [...items, ...mutations]);
    void flush();
  }, [userId, outbox, flush]);
  const mutate = useCallback((table: Table, verb: Mutation['verb'], row: Row, key = 'id') => transact([{ table, verb, row, key }]), [transact]);
  useEffect(() => {
    active.current = true; const session = ++lifecycle.current; outbox.resume();
    void (async () => {
      try {
        const [cached, stored, at] = await Promise.all([AsyncStorage.getItem(cacheKey), AsyncStorage.getItem(queueKey), AsyncStorage.getItem(`${cacheKey}:time`)]);
        if (!active.current || session !== lifecycle.current) return;
        if (cached) { cachedBase.current = JSON.parse(cached); setBase(cachedBase.current); } if (at) setSyncedAt(Number(at));
        outbox.restore(stored ? JSON.parse(stored) : []); setReady(true);
        const held = new Map(outbox.items.filter(m => m.held || m.capture && !m.undoClosed).map(m => [m.batch, m]));
        for (const [batch, item] of held) offerUndo(batch, item.undoText ?? 'removed', item.capture);
        await flush();
      } catch (err) { if (active.current && session === lifecycle.current) { setReady(true); setWriteError(String(err)); } }
    })();
    let refreshTimer: ReturnType<typeof setTimeout>;
    const channel = supabase.channel(`brief:${userId}`).on('postgres_changes', { event: '*', schema: 'public' }, () => { clearTimeout(refreshTimer); refreshTimer = setTimeout(() => { void refresh().catch(reportRefreshError); }, 180); }).subscribe();
    const subscription = AppState.addEventListener('change', state => { if (state === 'active') void flush(); });
    const network = Network.addNetworkStateListener(state => { if (state.isConnected) void flush(); });
    const timer = setInterval(() => { void flush(); }, 30000);
    return () => { active.current = false; lifecycle.current = session + 1; refreshing.current?.controller.abort(); refreshing.current = null; trailingRefresh.current = null; outbox.pause(); clearScope(userId); clearInterval(timer); clearTimeout(refreshTimer); subscription.remove(); network.remove(); void supabase.removeChannel(channel); };
  }, [userId, cacheKey, queueKey, flush, refresh, reportRefreshError, offerUndo, clearScope, outbox]);
  const retry = useCallback(() => { void flush(); }, [flush]);
  const pending = pendingMutations(queue);
  const error = writeError ?? refreshError;
  return <DataContext.Provider value={{ data: overlay(base, visibleMutations(queue)), userId, ready, syncing, pending: pending.length, syncedAt, pendingBriefIds: [...new Set(pending.filter(change => !change.held).flatMap(change => change.table === 'briefs' ? [String(change.row.id)] : change.row.brief_id ? [String(change.row.brief_id)] : []))], error, mutate, transact, defer, refresh, retry }}>{children}</DataContext.Provider>;
}
export function useData() { const data = useContext(DataContext); if (!data) throw new Error('DataProvider missing'); return data; }
