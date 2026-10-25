import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation } from './Navigation';
import { useData } from '../data/DataProvider';
import { useUI } from '../../ui/UIProvider';
import { colors } from '../../design/tokens';
import { DumpScreen } from '../capture/DumpScreen';
import { ProjectsScreen } from '../projects/ProjectsScreen';
import { ProjectScreen } from '../projects/ProjectScreen';
import { InboxScreen } from '../briefs/InboxScreen';
import { BriefScreen } from '../briefs/BriefScreen';
import { ChatsScreen } from '../chats/ChatsScreen';
import { NewChatScreen } from '../chats/NewChatScreen';
import { ChatScreen } from '../chats/ChatScreen';
import { DeskScreen } from '../desk/DeskScreen';
import { SettingsScreen } from '../settings/SettingsScreen';
import { SearchScreen } from '../search/SearchScreen';
import { NavIslands } from './NavIslands';
import { useOutsideCapture } from '../capture/useOutsideCapture';
import { QuickCaptureSheet } from '../capture/QuickCaptureSheet';
import { useShares } from '../capture/IncomingShares';
import { ShareSheet } from '../capture/ShareSheet';
import { CrashSheet } from '../capture/CrashSheet';
import { useNotifications } from '../settings/useNotifications';
import { useDeskToasts } from './useDeskToasts';

export function MobileShell() {
  const nav = useNavigation(); const store = useData(); const ui = useUI(); const [raw, setRaw] = useState(false); const [sort, setSort] = useState(0); const [create, setCreate] = useState(false);
  const [navigationReady, setNavigationReady] = useState(false);
  const outside = useOutsideCapture(navigationReady);
  useNotifications();
  useDeskToasts();
  const shares = useShares();
  const initialized = useRef(false); const root = nav.root;
  const preferences = store.data.user_settings[0]?.preferences;
  const setDisplayPreferences = ui.setDisplayPreferences;
  useEffect(() => { setDisplayPreferences(preferences ?? {}); }, [preferences, setDisplayPreferences]);
  const toast = ui.toast; const retry = store.retry;
  useEffect(() => {
    if (!store.ready || initialized.current) return;
    initialized.current = true;
    void AsyncStorage.getItem(`brief:${store.userId}:nav`).then(saved => {
      if (saved) { const state = JSON.parse(saved); setRaw(!!state.raw); setSort([0,1,2].includes(state.sort) ? state.sort : 0); }
      else setRaw(!!preferences?.raw);
      const screen = preferences?.opensOn;
      if ((screen === 'dump' || screen === 'projects' || screen === 'inbox' || screen === 'chats' || screen === 'desk') && nav.route.screen === 'dump') root({ screen });
    }).catch(() => {}).finally(() => setNavigationReady(true));
  }, [store.userId, store.ready, preferences, root, nav.route.screen]);
  useEffect(() => { if (store.error) toast({ text: store.error, tone: 'error', retry }); }, [store.error, toast, retry]);
  const action = () => {
    if (['brief','project'].includes(nav.route.screen)) { nav.back(); return; }
    if (nav.route.screen === 'dump') { setRaw(!raw); void AsyncStorage.setItem(`brief:${store.userId}:nav`, JSON.stringify({ raw: !raw, sort })); }
    else if (nav.route.screen === 'inbox') { const next = (sort + 1) % 3; setSort(next); void AsyncStorage.setItem(`brief:${store.userId}:nav`, JSON.stringify({ raw, sort: next })); }
    else if (nav.route.screen === 'projects') setCreate(true);
    else if (nav.route.screen === 'desk' && !store.data.pcs.length) nav.root({ screen: 'desk', pair: true });
    else nav.go({ screen: 'new-chat' });
  };
  const route = nav.route;
  if (!navigationReady) return <View style={{ flex: 1, backgroundColor: colors.ground }} />;
  return <View style={{ flex: 1, backgroundColor: colors.ground }}>
    {route.screen === 'dump' && <DumpScreen raw={raw} onRawChange={value => { setRaw(value); void AsyncStorage.setItem(`brief:${store.userId}:nav`, JSON.stringify({ raw: value, sort })); }} />}{route.screen === 'projects' && <ProjectsScreen create={create} onCreateDone={() => setCreate(false)} />}{route.screen === 'project' && <ProjectScreen key={route.id} id={route.id} />}{route.screen === 'inbox' && <InboxScreen sort={sort} />}{route.screen === 'brief' && <BriefScreen key={route.id} id={route.id} openAnswer={route.answer} />}{route.screen === 'chats' && <ChatsScreen />}{route.screen === 'new-chat' && <NewChatScreen briefIds={route.briefIds} />}{route.screen === 'chat' && <ChatScreen key={route.id} id={route.id} />}{route.screen === 'desk' && <DeskScreen key={route.pair ? 'pair' : 'desk'} initialPair={route.pair} />}{route.screen === 'settings' && <SettingsScreen section={route.section} />}{route.screen === 'search' && <SearchScreen projectId={route.projectId} />}
    <NavIslands raw={raw} sort={sort} action={action} />
    {outside.quick && <QuickCaptureSheet onClose={outside.closeQuick} />}
    {!!shares.queue.length && <ShareSheet key={shares.queue[0]!.id} />}
    {!shares.queue.length && !outside.quick && <CrashSheet enabled={route.screen === 'dump' && store.ready} />}
  </View>;
}
