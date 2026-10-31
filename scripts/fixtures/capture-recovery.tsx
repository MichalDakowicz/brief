import { registerRootComponent } from 'expo';
import { useState } from 'react';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
import { Geist_400Regular } from '@expo-google-fonts/geist/400Regular';
import { Geist_500Medium } from '@expo-google-fonts/geist/500Medium';
import { Geist_600SemiBold } from '@expo-google-fonts/geist/600SemiBold';
import { GeistMono_400Regular } from '@expo-google-fonts/geist-mono/400Regular';
import { DataContext, type Change, type Snapshot } from '../../mobile/src/features/data/DataProvider';
import { overlay } from '../../mobile/src/features/data/overlay';
import { Navigation } from '../../mobile/src/features/navigation/Navigation';
import { DumpScreen } from '../../mobile/src/features/capture/DumpScreen';
import { PictureProvider } from '../../mobile/src/features/briefs/PictureProvider';
import { UIProvider, useUI } from '../../mobile/src/ui/UIProvider';
import { Button } from '../../mobile/src/ui/Button';
import { Text } from '../../mobile/src/ui/Text';
import { navigationData } from './navigationData';

function Shell() {
  const ui = useUI(); const [raw, setRaw] = useState(false);
  const [data, setData] = useState<Snapshot>(() => ({ ...navigationData('unpaired'), user_settings: [{ user_id: 'capture-fixture', default_kind: 'idea' as const, default_agent: 'codex' as const, default_access: 'ask' as const, kind_order: ['idea','glitch','removal','question','research','copy','design'], preferences: {}, search_order: 'relevance', project_colours: [], selected_pc_id: null }] }));
  const [pending, setPending] = useState<{ changes: Change[]; resolve: () => void; reject: (error: Error) => void }>();
  const [lastIds, setLastIds] = useState('none'); const [attempts, setAttempts] = useState(0);
  const save = async (changes: Change[]) => {
    setAttempts(value => value + 1); setLastIds(changes.map(item => String(item.row.id)).join(','));
    await new Promise<void>((resolve, reject) => setPending({ changes, resolve, reject }));
  };
  const finish = () => { if (!pending) return; setData(old => overlay(old, pending.changes.map((item, i) => ({ ...item, id: `fixture-${i}`, batch: 'fixture', key: 'id' })))); pending.resolve(); setPending(undefined); };
  return <DataContext.Provider value={{ data: { ...data, user_settings: data.user_settings.map(item => ({ ...item, kind_order: [...item.kind_order] })) }, userId: 'capture-fixture', ready: true, syncing: false, pending: 0, pendingBriefIds: [], syncedAt: null, error: null, mutate: async () => {}, transact: save, defer: save, refresh: async () => {}, retry: () => {} }}>
    <View style={{ padding: 8, flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}><Button label="default research" onPress={() => setData(old => ({ ...old, user_settings: old.user_settings.map(item => ({ ...item, default_kind: 'research' })) }))} /><Button label="finish save" disabled={!pending} onPress={finish} /><Button label="fail save" disabled={!pending} onPress={() => { pending?.reject(new Error('fixture write failed')); setPending(undefined); }} /><Button label="raw mode" onPress={() => setRaw(value => !value)} /><Button label="dismiss error" onPress={() => ui.clearScope('fixture')} /><Text>{`attempts ${attempts} · saved ${data.briefs.length}`}</Text><Text selectable>{lastIds}</Text></View>
    <DumpScreen raw={raw} onRawChange={setRaw} />
  </DataContext.Provider>;
}
function Fixture() {
  const [fonts] = useFonts({ Geist_400Regular, Geist_500Medium, Geist_600SemiBold, GeistMono: GeistMono_400Regular });
  return <SafeAreaProvider><View style={{ flex: 1, alignItems: 'center', backgroundColor: '#090A0C' }}><View style={{ flex: 1, width: '100%', maxWidth: 430 }}>{fonts && <UIProvider><PictureProvider><Navigation><Shell /></Navigation></PictureProvider></UIProvider>}</View></View></SafeAreaProvider>;
}
registerRootComponent(Fixture);
