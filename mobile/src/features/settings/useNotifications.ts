import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { useData } from '../data/DataProvider';
import { useNavigation } from '../navigation/Navigation';

if (Platform.OS !== 'web') Notifications.setNotificationHandler({ handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }) });
export async function notificationPermission() {
  if (Platform.OS === 'web') return false;
  // Expo's enum value is 6 for HIGH (different from Android's raw constant 4).
  if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync('brief', { name: 'brief', importance: 6 });
  return (await Notifications.requestPermissionsAsync()).granted;
}
export function useNotifications() {
  const store = useData(); const { go } = useNavigation(); const seen = useRef<Set<string> | null>(null);
  const preferences = store.data.user_settings[0]?.preferences;
  useEffect(() => {
    const prefs = preferences ?? {};
    if (Platform.OS === 'web' || !store.ready || store.syncing) return;
    const waiting = store.data.questions.filter(q => !q.answered_at && !q.dismissed_at);
    const current = new Set(waiting.map(q => q.id));
    if (seen.current && prefs.notifications !== false) for (const question of waiting) if (!seen.current.has(question.id) && prefs['ping:questions'] !== false) {
      const brief = store.data.briefs.find(b => b.id === question.brief_id);
      void Notifications.getPermissionsAsync().then(permission => { if (permission.granted) return Notifications.scheduleNotificationAsync({ content: { title: 'brief · needs you', body: question.question, data: { briefId: brief?.id } }, trigger: null }); });
    }
    seen.current = current;
  }, [store.ready, store.syncing, store.data.questions, store.data.briefs, preferences]);
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const response = Notifications.addNotificationResponseReceivedListener(event => { const id = event.notification.request.content.data?.briefId; if (typeof id === 'string') go({ screen: 'brief', id }); });
    return () => response.remove();
  }, [go]);
}
