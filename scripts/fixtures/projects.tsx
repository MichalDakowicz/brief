import { registerRootComponent } from 'expo';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, Pressable, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
import { Geist_400Regular } from '@expo-google-fonts/geist/400Regular';
import { Geist_500Medium } from '@expo-google-fonts/geist/500Medium';
import { Geist_600SemiBold } from '@expo-google-fonts/geist/600SemiBold';
import { GeistMono_400Regular } from '@expo-google-fonts/geist-mono/400Regular';
import { DataContext, type Change } from '../../mobile/src/features/data/DataProvider';
import { Navigation, useNavigation } from '../../mobile/src/features/navigation/Navigation';
import { ProjectsScreen } from '../../mobile/src/features/projects/ProjectsScreen';
import { ProjectScreen } from '../../mobile/src/features/projects/ProjectScreen';
import { NavIslands } from '../../mobile/src/features/navigation/NavIslands';
import { PictureProvider } from '../../mobile/src/features/briefs/PictureProvider';
import { SearchScreen } from '../../mobile/src/features/search/SearchScreen';
import { SettingsScreen } from '../../mobile/src/features/settings/SettingsScreen';
import { UIProvider, useUI } from '../../mobile/src/ui/UIProvider';
import { Text } from '../../mobile/src/ui/Text';
import { overlay } from '../../mobile/src/features/data/overlay';
import { projectData } from './projectData';

if (new URL(window.location.href).searchParams.get('motion') === 'reduce') AccessibilityInfo.isReduceMotionEnabled = async () => true;
function Shell() {
  const nav = useNavigation(); const ui = useUI(); const [data, setData] = useState(projectData); const [create, setCreate] = useState(false); const [large, setLarge] = useState(false);
  const configure = ui.setDisplayPreferences;
  useEffect(() => configure({ textSize: large ? 'large' : 'normal', haptics: false }), [configure, large]);
  const apply = async (changes: Change[]) => { setData(old => overlay(old, changes.map((change, index) => ({ ...change, id: `mutation-${index}`, batch: 'fixture', key: change.key ?? 'id' })))); };
  const defer = async (changes: Change[], text: string) => { const previous = data; await apply(changes); ui.toast({ text, tone: 'undo', undo: () => setData(previous) }); };
  const button = (label: string, action: () => void) => <Pressable key={label} accessibilityRole="button" onPress={action} style={{ padding: 6 }}><Text size={12}>{label}</Text></Pressable>;
  return <DataContext.Provider value={{ data, userId: 'projects-fixture', ready: true, syncing: false, pending: 0, pendingBriefIds: [], syncedAt: null, error: null, mutate: async (table, verb, row, key) => apply([{ table, verb, row, key }]), transact: apply, defer, refresh: async () => {}, retry: () => {} }}>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{button('shelf', () => nav.root({ screen: 'projects' }))}{button('project', () => nav.go({ screen: 'project', id: 'brief' }))}{button('settings', () => nav.go({ screen: 'settings', section: 'dump' }))}{button('offline', () => setData(old => ({ ...old, pcs: old.pcs.map(pc => ({ ...pc, last_seen_at: null })) })))}{button('large text', () => setLarge(value => !value))}</View>
    {nav.route.screen === 'projects' ? <ProjectsScreen create={create} onCreateDone={() => setCreate(false)} /> : nav.route.screen === 'project' ? <ProjectScreen id={nav.route.id} /> : nav.route.screen === 'search' ? <SearchScreen projectId={nav.route.projectId} /> : nav.route.screen === 'settings' ? <SettingsScreen section={nav.route.section} /> : <View><Text>{`destination ${nav.route.screen}`}</Text></View>}
    <NavIslands raw={false} sort={0} action={() => setCreate(true)} />
  </DataContext.Provider>;
}
function Fixture() {
  const [fonts] = useFonts({ Geist_400Regular, Geist_500Medium, Geist_600SemiBold, GeistMono: GeistMono_400Regular });
  return <SafeAreaProvider><View style={{ flex: 1, backgroundColor: '#090A0C', alignItems: 'center' }}><View style={{ flex: 1, width: '100%', maxWidth: 430 }}>{fonts && <UIProvider><PictureProvider><Navigation><Shell /></Navigation></PictureProvider></UIProvider>}</View></View></SafeAreaProvider>;
}
registerRootComponent(Fixture);
