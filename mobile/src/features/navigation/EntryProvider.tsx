import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';
import * as Linking from 'expo-linking';
import * as Notifications from 'expo-notifications';
import * as Crypto from 'expo-crypto';
import { durableStorage } from '../../lib/durableStorage';
import { EntryInbox, type PendingEntry } from './entryInbox';
import { bypassEntryURL, notificationTarget, parseEntryURL } from './entryTarget';

type EntryState = { ready: boolean; bypass: boolean; pending?: PendingEntry; consume: (key: string) => Promise<void> };
const Context = createContext<EntryState | null>(null);
export function EntryProvider({ children }: { children: ReactNode }) {
  const [inbox] = useState(() => new EntryInbox(durableStorage));
  const [state, setState] = useState<{ ready: boolean; bypass: boolean; pending?: PendingEntry }>({ ready: false, bypass: false });
  useEffect(() => {
    let active = true; let booted = false; const buffered: PendingEntry[] = [];
    const publish = (pending?: PendingEntry) => { if (active) setState(old => ({ ready: true, bypass: old.bypass || !!pending, pending })); };
    const receive = (entry: PendingEntry) => {
      if (!booted) { buffered.push(entry); return; }
      void inbox.enqueue(entry).then(publish).catch(() => {});
    };
    const response = (value: Notifications.NotificationResponse | null) => {
      if (!value) return;
      const request = value.notification.request; const data = request.content.data ?? {};
      const target = notificationTarget(data); if (!target) return;
      receive({ key: `notification:${request.identifier}:${value.notification.date}:${value.actionIdentifier}`, target, userId: typeof data.userId === 'string' ? data.userId : undefined, notification: true });
    };
    const url = (value: string) => {
      if (bypassEntryURL(value) && active) setState(old => ({ ...old, bypass: true }));
      const target = parseEntryURL(value);
      if (target) receive({ key: Crypto.randomUUID(), target, notification: false });
    };
    const links = Linking.addEventListener('url', event => url(event.url));
    const notifications = Platform.OS !== 'web' ? Notifications.addNotificationResponseReceivedListener(response) : undefined;
    void (async () => {
      const saved = await inbox.load();
      const initial = await Linking.getInitialURL().catch(() => null);
      if (initial) url(initial);
      if (Platform.OS !== 'web') { try { response(Notifications.getLastNotificationResponse()); } catch { /* OS response API can be unavailable during startup. */ } }
      let pending = saved;
      for (const entry of buffered) pending = await inbox.enqueue(entry);
      booted = true;
      publish(pending);
    })().catch(() => { booted = true; publish(); });
    return () => { active = false; links.remove(); notifications?.remove(); };
  }, [inbox]);
  const consume = useCallback(async (key: string) => { const pending = await inbox.consume(key); setState(old => ({ ...old, pending })); }, [inbox]);
  return <Context.Provider value={{ ...state, consume }}>{children}</Context.Provider>;
}
export function useEntry() { const entry = useContext(Context); if (!entry) throw new Error('EntryProvider missing'); return entry; }
