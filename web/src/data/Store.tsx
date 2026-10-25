import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { emptySnapshot, overlay, type Snapshot, type Change, type Mutation } from '@brief/core';
import { supabase, tokenRetry } from '../lib/supabase';
import { getRecord, putRecord, updateRecord } from './persistence';
import type { StoreValue } from './storeTypes';
import { queueChanges, removeBatch } from './queue';
import { fetchSnapshot } from './fetchSnapshot';
import { attachmentPath, syncAttachments } from './attachments';
import { createSyncRetry } from './syncRetry';
const Context = createContext<StoreValue | null>(null);
export function Store({ userId, preview, children }: { userId: string; preview: boolean; children: ReactNode }) {
  const [base, setBase] = useState<Snapshot>(emptySnapshot),
    [queue, setQueue] = useState<Mutation[]>([]),
    [ready, setReady] = useState(false),
    [syncing, setSyncing] = useState(false),
    [error, setError] = useState<string | null>(null);
  const pending = useRef<Mutation[]>([]),
    current = useRef(base),
    peers = useRef<BroadcastChannel | null>(null),
    alive = useRef(true),
    busy = useRef(false),
    revision = useRef(0),
    again = useRef(false),
    retryState = useRef(createSyncRetry()),
    flushRef = useRef<(force?: boolean) => Promise<void>>(async () => {});
  const key = 'brief-web:' + userId,
    lock = useRef<Promise<void>>(Promise.resolve());
  const persist = (update: Mutation[] | ((old: Mutation[]) => Mutation[])) => {
    const operation = lock.current
      .catch(() => {})
      .then(async () => {
        const next = await updateRecord<Mutation[]>(key + ':outbox', [], (stored) =>
          typeof update === 'function' ? update(stored) : update,
        );
        peers.current?.postMessage('changed');
        if (alive.current) {
          pending.current = next;
          setQueue(next);
        }
      });
    lock.current = operation;
    return operation;
  };
  const saveBase = async (next: Snapshot, version = ++revision.current) => {
    if (version !== revision.current) return;
    await putRecord(key + ':cache', next);
    peers.current?.postMessage('changed');
    if (alive.current && version === revision.current) {
      current.current = next;
      setBase(next);
    }
  };
  const refresh = async () => {
    if (preview) return;
    const version = ++revision.current;
    const next = await fetchSnapshot();
    if (alive.current && version === revision.current) {
      await saveBase(next, version);
      setError(null);
    }
  };
  const flush = async () => {
    if (!alive.current || !retryState.current.ready(Date.now())) return;
    if (busy.current) {
      again.current = true;
      return;
    }
    busy.current = true;
    setSyncing(true);
    try {
      if (!preview && !navigator.onLine) throw new Error('offline · saved in this browser');
      const [stored, cached] = await Promise.all([
        getRecord<Mutation[]>(key + ':outbox'),
        getRecord<Snapshot>(key + ':cache'),
      ]);
      if (!alive.current) return;
      pending.current = stored ?? [];
      setQueue(pending.current);
      if (cached) {
        current.current = cached;
        setBase(cached);
      }
      while (pending.current.length && alive.current) {
        const first = pending.current[0];
        if (first.held && first.releaseAt! > Date.now()) break;
        let batch = pending.current.filter((m) => m.batch === first.batch);
        if (!preview) {
          batch = await syncAttachments(batch, {
            readBlob: (id) => getRecord<Blob>(key + ':file:' + id),
            savePath: (_id, oldPath, path) =>
              persist((old) =>
                old.map((m) =>
                  m.table === 'attachments' && m.row.storage_path === oldPath
                    ? { ...m, row: { ...m.row, storage_path: path } }
                    : m,
                ),
              ),
            upload: async (path, blob, mime) => {
              const result = await supabase.storage
                .from('brief-files')
                .upload(path, blob, { upsert: true, contentType: mime });
              if (result.error) throw result.error;
            },
          });
          await tokenRetry(() =>
            supabase.rpc('apply_changes', {
              p_changes: batch.map(({ table, verb, row, key }) => ({ table, verb, row, key })),
            }),
          );
        }
        await saveBase(overlay(current.current, batch));
        await persist((old) => old.filter((m) => m.batch !== first.batch));
      }
      if (!preview && pending.current.length === 0) await refresh();
      retryState.current.reset();
    } catch (err) {
      retryState.current.fail(Date.now());
      if (!preview && navigator.onLine) {
        // Incoming changes remain visible beneath the durable local outbox.
        try {
          await refresh();
        } catch {
          /* Keep the original sync error. */
        }
      }
      if (alive.current) setError(err instanceof Error ? err.message : String(err));
    } finally {
      busy.current = false;
      if (alive.current) {
        setSyncing(false);
        if (again.current) {
          again.current = false;
          void flushRef.current();
        }
      }
    }
  };
  useEffect(() => {
    flushRef.current = (force = false) => {
      if (force) retryState.current.reset();
      return navigator.locks.request(key + ':sync', { ifAvailable: true }, (acquired) =>
        acquired ? flush() : Promise.resolve(),
      );
    };
  });
  const transact = async (changes: Change[]) => {
    const batch = crypto.randomUUID();
    await lock.current.catch(() => {});
    await persist((old) => [...old, ...queueChanges(changes, userId, batch, () => crypto.randomUUID())]);
    void flushRef.current();
  };
  const defer = async (changes: Change[]) => {
    const batch = crypto.randomUUID();
    await persist((old) => [
      ...old,
      ...queueChanges(changes, userId, batch, () => crypto.randomUUID(), Date.now() + 5000),
    ]);
    return () => {
      void persist((old) => removeBatch(old, batch)).catch((e) => setError(String(e)));
    };
  };
  const upload = async (file: File, parent: { brief_id?: string; chat_id?: string }) => {
    if (file.size > 50 * 1024 * 1024) throw new Error('files can be up to 50 MB');
    const id = crypto.randomUUID(),
      path = attachmentPath(userId, id, file.name);
    await putRecord(key + ':file:' + id, file);
    await transact([
      {
        table: 'attachments',
        verb: 'upsert',
        row: {
          id,
          ...parent,
          storage_path: path,
          name: file.name,
          mime_type: file.type || 'application/octet-stream',
          size_bytes: file.size,
        },
      },
    ]);
  };
  useEffect(() => {
    alive.current = true;
    const peer = 'BroadcastChannel' in window ? new BroadcastChannel(key) : null;
    peers.current = peer;
    if (peer)
      peer.onmessage = () => {
        void Promise.all([getRecord<Snapshot>(key + ':cache'), getRecord<Mutation[]>(key + ':outbox')])
          .then(([cached, outbox]) => {
            if (!alive.current) return;
            revision.current++;
            if (cached) {
              current.current = cached;
              setBase(cached);
            }
            pending.current = outbox ?? [];
            setQueue(pending.current);
          })
          .catch((e) => setError(String(e)));
      };
    let debounce: ReturnType<typeof setTimeout>;
    void (async () => {
      try {
        const [cached, outbox] = await Promise.all([
          getRecord<Snapshot>(key + ':cache'),
          getRecord<Mutation[]>(key + ':outbox'),
        ]);
        if (!alive.current) return;
        const initial =
          cached ?? (preview && import.meta.env.DEV ? (await import('./fixture')).designFixture() : emptySnapshot());
        current.current = initial;
        setBase(initial);
        pending.current = outbox ?? [];
        setQueue(pending.current);
        setReady(true);
        void flushRef.current();
      } catch (e) {
        setError(String(e));
        setReady(true);
      }
    })();
    const online = () => void flushRef.current();
    const focus = () => {
      if (!document.hidden) void flushRef.current();
    };
    window.addEventListener('online', online);
    document.addEventListener('visibilitychange', focus);
    const channel = preview
      ? null
      : supabase
          .channel('brief-web:' + userId)
          .on('postgres_changes', { event: '*', schema: 'public' }, () => {
            clearTimeout(debounce);
            debounce = setTimeout(() => void flushRef.current(), 180);
          })
          .subscribe();
    let lastPoll = Date.now();
    const timer = setInterval(() => {
      if (pending.current.length || (!document.hidden && Date.now() - lastPoll >= 30000)) {
        lastPoll = Date.now();
        void flushRef.current();
      }
    }, 1000);
    return () => {
      alive.current = false;
      peer?.close();
      peers.current = null;
      clearInterval(timer);
      clearTimeout(debounce);
      window.removeEventListener('online', online);
      document.removeEventListener('visibilitychange', focus);
      if (channel) void supabase.removeChannel(channel);
    };
  }, [key, preview, userId]);
  const data = useMemo(() => overlay(base, queue), [base, queue]);
  return (
    <Context.Provider
      value={{
        data,
        userId,
        ready,
        pending: queue.length,
        error,
        syncing,
        preview,
        transact,
        defer,
        refresh,
        retry: () => flushRef.current(true),
        upload,
        mutate: (table, verb, row, key) => transact([{ table, verb, row, key }]),
      }}
    >
      {children}
    </Context.Provider>
  );
}
export function useStore() {
  const value = useContext(Context);
  if (!value) throw new Error('Store missing');
  return value;
}
