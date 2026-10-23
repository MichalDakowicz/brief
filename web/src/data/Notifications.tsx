import { useEffect, useEffectEvent, useRef } from 'react';
import type { Row } from '@brief/core';
import { useStore } from './Store';
import { useNavigation } from '../navigation/Navigation';
import { useDraft } from '../lib/useDraft';
import { useUI } from '../ui/UI';
import { pings, holdPing, type Ping } from './notificationRules';
export function Notifications() {
  const store = useStore(),
    nav = useNavigation(),
    ui = useUI(),
    [local] = useDraft<Row>('brief-web:preferences', {}),
    seen = useRef<Set<string> | null>(null),
    held = useRef(new Map<string, Ping>()),
    prefs = store.data.user_settings[0]?.preferences,
    pane = nav.panes.find((p) => p.id === nav.focused) ?? nav.panes[0],
    tab = pane.tabs.find((t) => t.id === pane.active)!,
    chatOpen = tab.path.startsWith('/chats/');
  const openPing = useEffectEvent((path: string, title: string) => nav.open(path, title));
  useEffect(() => {
    const waiting =
      store.data.approvals.filter((a) => a.state === 'waiting').length +
      store.data.questions.filter((q) => !q.answered_at && !q.dismissed_at).length;
    document.title = (local.tabCount !== false && waiting ? '(' + waiting + ') ' : '') + tab.label + ' · brief';
  }, [store.data.approvals, store.data.questions, local.tabCount, tab.label, tab.path, nav.focused]);
  useEffect(() => {
    const current = pings(store.data);
    if (!seen.current) {
      if (current.length || store.data.shelves.length) seen.current = new Set(current.map((p) => p.id));
      return;
    }
    const fresh = current.filter((p) => !seen.current!.has(p.id));
    seen.current = new Set(current.map((p) => p.id));
    for (const ping of fresh) if (prefs?.['ping:' + ping.kind] !== false) held.current.set(ping.id, ping);
    const deliver = async (ping: Ping) => {
      if (!local.notifications || !('Notification' in window) || Notification.permission !== 'granted') return;
      const registration = 'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistration() : undefined;
      if (registration)
        await registration.showNotification(ping.title, {
          body: ping.body,
          icon: '/mark.svg',
          tag: ping.id,
          data: { path: ping.path },
        });
      else {
        const notification = new Notification(ping.title, { body: ping.body, icon: '/mark.svg', tag: ping.id });
        notification.onclick = () => {
          window.focus();
          openPing(ping.path, ping.title);
          notification.close();
        };
      }
    };
    const flush = () => {
      const currentIds = new Set(pings(store.data).map((p) => p.id));
      for (const [id, ping] of held.current) {
        if (!currentIds.has(id)) {
          held.current.delete(id);
          continue;
        }
        if (holdPing(ping, prefs ?? {}, chatOpen)) continue;
        held.current.delete(id);
        void deliver(ping).catch(ui.report);
      }
    };
    flush();
    const timer = setInterval(flush, 30000);
    return () => clearInterval(timer);
  }, [store.data, prefs, local.notifications, chatOpen, nav, ui]);
  return null;
}
