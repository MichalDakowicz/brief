import { registerRootComponent } from 'expo';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
import { Geist_400Regular } from '@expo-google-fonts/geist/400Regular';
import { Geist_500Medium } from '@expo-google-fonts/geist/500Medium';
import { Geist_600SemiBold } from '@expo-google-fonts/geist/600SemiBold';
import { GeistMono_400Regular } from '@expo-google-fonts/geist-mono/400Regular';
import { BriefScreen } from '../../mobile/src/features/briefs/BriefScreen';
import { InboxScreen } from '../../mobile/src/features/briefs/InboxScreen';
import { PictureProvider } from '../../mobile/src/features/briefs/PictureProvider';
import { DumpScreen } from '../../mobile/src/features/capture/DumpScreen';
import { DataContext, type Change } from '../../mobile/src/features/data/DataProvider';
import { overlay } from '../../mobile/src/features/data/overlay';
import { Navigation, useNavigation } from '../../mobile/src/features/navigation/Navigation';
import { NavIslands } from '../../mobile/src/features/navigation/NavIslands';
import { ProjectScreen } from '../../mobile/src/features/projects/ProjectScreen';
import { ProjectsScreen } from '../../mobile/src/features/projects/ProjectsScreen';
import { SearchScreen } from '../../mobile/src/features/search/SearchScreen';
import { SettingsScreen } from '../../mobile/src/features/settings/SettingsScreen';
import type { Route } from '../../mobile/src/lib/model';
import { Text } from '../../mobile/src/ui/Text';
import { UIProvider, useUI } from '../../mobile/src/ui/UIProvider';
import { parityBrief, parityProject, visualParityData } from './visualParityData';

const routes: [string, Route][] = [
  ['capture', { screen: 'dump' }], ['catalog', { screen: 'projects' }],
  ['project', { screen: 'project', id: parityProject }], ['brief detail', { screen: 'brief', id: parityBrief }],
  ['inbox', { screen: 'inbox' }], ['search', { screen: 'search' }],
  ['dump preferences', { screen: 'settings', section: 'dump' }], ['account', { screen: 'settings', section: 'account' }],
];

function Shell() {
  const nav = useNavigation();
  const ui = useUI();
  const [data, setData] = useState(visualParityData);
  const [raw, setRaw] = useState(false);
  const [sort, setSort] = useState(0);
  const [create, setCreate] = useState(false);
  const [saveMode, setSaveMode] = useState<'normal' | 'fail' | 'wait'>('normal');
  const [finish, setFinish] = useState<() => void>();
  const apply = async (changes: Change[]) => {
    setData(old => overlay(old, changes.map((change, index) => ({
      ...change, id: String(index), batch: 'visual-parity', key: change.key ?? 'id',
    }))));
  };
  const defer = async (changes: Change[], message: string) => {
    if (saveMode === 'fail') throw new Error('fixture write failed');
    if (saveMode === 'wait') await new Promise<void>(resolve => setFinish(() => resolve));
    setFinish(undefined);
    const before = data;
    await apply(changes);
    ui.toast({ text: message, tone: 'undo', undo: () => setData(before) });
  };
  const button = (label: string, onPress: () => void) => (
    <Pressable key={label} accessibilityRole="button" accessibilityLabel={'fixture ' + label} onPress={onPress} style={{ padding: 6 }}>
      <Text size={12}>{label}</Text>
    </Pressable>
  );
  const route = nav.route;
  const screen = route.screen === 'dump' ? <DumpScreen raw={raw} onRawChange={setRaw} />
    : route.screen === 'projects' ? <ProjectsScreen create={create} onCreateDone={() => setCreate(false)} />
      : route.screen === 'project' ? <ProjectScreen id={route.id} />
        : route.screen === 'brief' ? <BriefScreen id={route.id} />
          : route.screen === 'inbox' ? <InboxScreen sort={sort} />
            : route.screen === 'search' ? <SearchScreen projectId={route.projectId} />
              : route.screen === 'settings' ? <SettingsScreen section={route.section} /> : null;
  return <DataContext.Provider value={{
    data, userId: 'visual-parity', ready: true, syncing: false, pending: 0, pendingBriefIds: [], syncedAt: null,
    error: null, mutate: async (table, verb, row, key) => apply([{ table, verb, row, key }]),
    transact: apply, defer, refresh: async () => {}, retry: () => {},
  }}>
    <View accessibilityRole="toolbar" style={{ flexDirection: 'row', flexWrap: 'wrap', backgroundColor: '#0C0D0E' }}>
      {routes.map(([label, next]) => button(label, () => nav.root(next)))}
      {button('empty inbox', () => { setData(visualParityData(true)); nav.root({ screen: 'inbox' }); })}
      {button('wait on save', () => setSaveMode('wait'))}
      {button('complete save', () => finish?.())}
      {button('fail save', () => setSaveMode('fail'))}
      {button('large text', () => ui.setDisplayPreferences({ textSize: 'large' }))}
    </View>
    {screen}
    <NavIslands raw={raw} sort={sort} action={() => {
      if (route.screen === 'inbox') setSort(value => (value + 1) % 3);
      else if (route.screen === 'dump') setRaw(value => !value);
      else if (route.screen === 'projects') setCreate(true);
      else nav.back();
    }} />
  </DataContext.Provider>;
}

function VisualParity() {
  const [fonts] = useFonts({ Geist_400Regular, Geist_500Medium, Geist_600SemiBold, GeistMono: GeistMono_400Regular });
  return <SafeAreaProvider style={{ backgroundColor: '#0E0F11' }}>
    {fonts && <UIProvider><PictureProvider><Navigation><Shell /></Navigation></PictureProvider></UIProvider>}
  </SafeAreaProvider>;
}

registerRootComponent(VisualParity);
