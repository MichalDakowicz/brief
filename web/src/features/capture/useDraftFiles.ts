import { useEffect, useEffectEvent, useMemo, useState, useSyncExternalStore } from 'react';
import { getRecord, updateRecord } from '../../data/persistence';
import { useUI } from '../../ui/UI';
import { createDraftFiles } from './draftFiles';
import type { DraftFileRecord } from './draftFileChanges';
export function useDraftFiles<T extends object = File>(
  key: string,
  initial: T[] = [],
  decode?: (saved: unknown) => T[],
) {
  const [first] = useState(initial),
    ui = useUI(),
    report = useEffectEvent(ui.report),
    draft = useMemo(
      () =>
        createDraftFiles(first, {
          read: () => getRecord(key),
          update: (apply) => updateRecord<DraftFileRecord<T>>(key, { version: 1, entries: [] }, apply),
          decode,
          changed: () => {
            window.dispatchEvent(new CustomEvent('brief:draft-files', { detail: key }));
            const channel = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('brief:draft-files');
            channel?.postMessage(key);
            channel?.close();
          },
        }),
      [key, first, decode],
    ),
    snapshot = useSyncExternalStore(draft.subscribe, draft.snapshot);
  useEffect(() => {
    void draft.restore().catch(() => {});
    const refresh = () => void draft.refresh().catch(() => {}),
      local = (event: Event) => {
        if ((event as CustomEvent).detail === key) refresh();
      },
      peer = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('brief:draft-files');
    if (peer)
      peer.onmessage = (event: MessageEvent) => {
        if (event.data === key) refresh();
      };
    window.addEventListener('brief:draft-files', local);
    window.addEventListener('focus', refresh);
    const visible = () => {
      if (!document.hidden) refresh();
    };
    document.addEventListener('visibilitychange', visible);
    return () => {
      peer?.close();
      window.removeEventListener('brief:draft-files', local);
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', visible);
    };
  }, [draft, key]);
  useEffect(() => {
    if (snapshot.unhandledError) report(snapshot.unhandledError);
  }, [snapshot.unhandledError]);
  return [
    snapshot.files,
    draft.set,
    snapshot.ready,
    draft.restore,
    draft.settled,
    draft.replace,
    draft.remove,
    draft.matches,
  ] as const;
}
