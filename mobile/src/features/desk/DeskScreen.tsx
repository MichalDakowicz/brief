import { useState } from 'react';
import { View } from 'react-native';
import { useCameraPermissions } from 'expo-camera';
import { useData } from '../data/DataProvider';
import { Page } from '../../ui/Page';
import { Text } from '../../ui/Text';
import { Button } from '../../ui/Button';
import { Sheet } from '../../ui/Sheet';
import { Icon } from '../../ui/Icon';
import { IconButton } from '../../ui/IconButton';
import { useUI } from '../../ui/UIProvider';
import { colors } from '../../design/tokens';
import { isOnline } from '../../lib/model';
import { ScannerFrame } from '../auth/ScannerFrame';
import { PairingCode } from './PairingCode';
import { useNavigation } from '../navigation/Navigation';
import { supabase } from '../../lib/supabase';

export function DeskScreen({ initialPair = false }: { initialPair?: boolean }) {
  const store = useData(); const ui = useUI(); const nav = useNavigation(); const [pairError, setPairError] = useState(''); const [pairedId, setPairedId] = useState<string>(); const [pairing, setPairing] = useState<'scan' | 'type' | null>(initialPair ? 'type' : null); const [code, setCode] = useState(''); const [busy, setBusy] = useState(false); const [permission, requestPermission] = useCameraPermissions();
  const closePairing = () => { setPairing(null); nav.root({ screen: 'desk' }); };
  const selected = store.data.user_settings[0]?.selected_pc_id; const pc = store.data.pcs.find(p => p.id === selected) ?? store.data.pcs[0];
  const pair = async (value: string) => {
    setBusy(true); setPairError('');
    try { const result = await supabase.rpc('pair_pc', { p_code: value.trim().toUpperCase() }); if (result.error) throw result.error; await store.refresh(); setPairing(null); setPairedId(String(result.data)); ui.toast({ text: 'pc paired' }); }
    catch (err) { const message = err instanceof Error ? err.message : String(err); setPairError(message); ui.toast({ text: message, tone: 'error' }); }
    finally { setBusy(false); }
  };
  const selectPC = () => ui.menu('your pcs', [...store.data.pcs.map(p => ({ label: p.name, detail: isOnline(p) ? 'online' : 'offline', action: () => { const settings = store.data.user_settings[0]; void store.mutate('user_settings', settings ? 'update' : 'upsert', { user_id: store.userId, selected_pc_id: p.id }, 'user_id'); } })), { label: 'pair another pc', icon: 'plus', action: () => setPairing('type') }]);
  if (pairing === 'scan' && permission?.granted) return <ScannerFrame title="point at the code in brief's tray on your pc" back={closePairing} typeCode={() => setPairing('type')} scan={busy ? undefined : ({ data }) => { const match = /^brief:\/\/pair\?code=([A-Z2-9]{6})$/i.exec(data); if (match) void pair(match[1]!); }} />;
  const paired = store.data.pcs.find(item => item.id === pairedId);
  if (paired) return <Page title="desk"><View style={{ paddingTop: 100, alignItems: 'center', gap: 16 }}><Icon name="check" color={colors.live} size={40} /><Text size={20} weight="semibold">{paired.name} is paired</Text><Text size={14.5} color={colors.secondary}>it found {paired.agents.join(', ')}, and the folders claude may use.</Text><Button label="open the desk" tone="live" onPress={() => setPairedId(undefined)} /><Text mono muted size={12}>{paired.platform} · {store.data.trusted_folders.filter(folder => folder.pc_id === paired.id).length} folders trusted</Text></View></Page>;
  return <Page collapsible title={pc?.name ?? 'desk'} onTitlePress={pc ? selectPC : undefined} action={pc && <><IconButton name="down" label="your pcs" onPress={selectPC} /><IconButton name="more" label="pc options" onPress={() => ui.menu(pc.name, [{ label: 'agents', detail: pc.agents.join(' · '), action: () => {} }, { label: 'folders', detail: `${store.data.trusted_folders.filter(f => f.pc_id === pc.id).length} trusted`, action: () => ui.menu('trusted folders', store.data.trusted_folders.filter(f => f.pc_id === pc.id).map(f => ({ label: String(f.path), action: () => {} }))) }, { label: 'forget this pc', icon: 'drop', destructive: true, action: () => { void ui.confirm({ title: `forget ${pc.name}?`, body: 'it leaves your account. its chats stay saved and readable. to send to it again, pair by scanning its code.', keep: 'keep it', action: 'forget' }).then(ok => { if (ok) void store.mutate('pcs', 'delete', { id: pc.id }); }); } }])} /></>}>
    {!pc ? <View style={{ paddingTop: 110, alignItems: 'center', gap: 18 }}><View style={{ width: 72, height: 72, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.edge, borderRadius: 22, alignItems: 'center', justifyContent: 'center' }}><Icon name="desk" size={32} /></View><Text size={20} weight="semibold">pair with your pc</Text><Text size={14.5} color={colors.secondary} style={{ lineHeight: 22, textAlign: 'center' }}>open brief on the pc, go to this pc from its tray, and scan the code it shows.</Text><Button label="scan the code" tone="live" onPress={() => { void requestPermission().then(result => { if (result.granted) setPairing('scan'); }); }} /><Button label="or type the code instead" tone="ghost" onPress={() => setPairing('type')} /></View> : <><View style={{ padding: 16, backgroundColor: colors.panel, borderRadius: 20, gap: 10 }}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><View style={{ width: 48, height: 48, borderRadius: 16, backgroundColor: colors.plate, alignItems: 'center', justifyContent: 'center' }}><Icon name="desk" size={26} /></View><View style={{ gap: 6 }}><Text weight="semibold">{pc.name}</Text><View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: isOnline(pc) ? colors.live : 'transparent', borderWidth: 1, borderColor: isOnline(pc) ? colors.live : colors.quiet }} /></View></View><Text mono size={12} color={isOnline(pc) ? colors.live : colors.muted}>{isOnline(pc) ? 'online' : 'offline'} · {pc.platform} · {pc.agents.length} agents</Text><View style={{ flexDirection: 'row', gap: 6 }}>{Array.from({ length: pc.slots }, (_, i) => <View key={i} style={{ width: 22, height: 8, borderRadius: 4, backgroundColor: store.data.chats.filter(c => c.pc_id === pc.id && c.state === 'running').length > i ? colors.live : colors.selected }} />)}</View></View>{store.data.chats.some(c => c.pc_id === pc.id && c.state === 'needs_you') && <Button label={`${store.data.chats.filter(c => c.pc_id === pc.id && c.state === 'needs_you').length} run waits on you at the pc`} onPress={() => { const chat = store.data.chats.find(c => c.pc_id === pc.id && c.state === 'needs_you'); if (chat) nav.go({ screen: 'chat', id: chat.id }); }} />}<Text mono muted size={12}>folders</Text>{store.data.trusted_folders.filter(f => f.pc_id === pc.id).map(f => <View key={String(f.id)} style={{ paddingVertical: 12 }}><Text mono size={13}>{String(f.path)}</Text><Text mono muted size={12}>trusted on {pc.name}</Text></View>)}</>}
    {pairing === 'type' && <Sheet title="type the code" onClose={closePairing}><Text muted>the six characters under the code on the pc</Text><PairingCode value={code} onChange={setCode} disabled={busy} />{!!pairError && <Text color={colors.rose}>{pairError}</Text>}<Button label="pair" tone="live" busy={busy} disabled={code.length !== 6} onPress={() => { void pair(code); }} /></Sheet>}

  </Page>;
}
