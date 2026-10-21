import { useState } from 'react';
import { View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useData } from '../data/DataProvider';
import { Page } from '../../ui/Page';
import { Text } from '../../ui/Text';
import { Button } from '../../ui/Button';
import { Field } from '../../ui/Field';
import { Sheet } from '../../ui/Sheet';
import { Icon } from '../../ui/Icon';
import { IconButton } from '../../ui/IconButton';
import { useUI } from '../../ui/UIProvider';
import { colors } from '../../design/tokens';
import { isOnline } from '../../lib/model';
import { supabase } from '../../lib/supabase';

export function DeskScreen() {
  const store = useData(); const ui = useUI(); const [pairing, setPairing] = useState<'scan' | 'type' | null>(null); const [code, setCode] = useState(''); const [busy, setBusy] = useState(false); const [permission, requestPermission] = useCameraPermissions();
  const selected = store.data.user_settings[0]?.selected_pc_id; const pc = store.data.pcs.find(p => p.id === selected) ?? store.data.pcs[0];
  const pair = async (value: string) => {
    setBusy(true);
    try { const result = await supabase.rpc('pair_pc', { p_code: value.trim().toUpperCase() }); if (result.error) throw result.error; await store.refresh(); setPairing(null); ui.toast({ text: 'pc paired' }); }
    catch (err) { ui.toast({ text: err instanceof Error ? err.message : String(err), tone: 'error' }); }
    finally { setBusy(false); }
  };
  const selectPC = () => ui.menu('your pcs', [...store.data.pcs.map(p => ({ label: p.name, detail: isOnline(p) ? 'online' : 'offline', action: () => { const settings = store.data.user_settings[0]; void store.mutate('user_settings', settings ? 'update' : 'upsert', { user_id: store.userId, selected_pc_id: p.id }, 'user_id'); } })), { label: 'pair another pc', icon: 'plus', action: () => setPairing('type') }]);
  return <Page title={pc?.name ?? 'desk'} action={pc && <><IconButton name="down" label="your pcs" onPress={selectPC} /><IconButton name="more" label="pc options" onPress={() => ui.menu(pc.name, [{ label: 'agents', detail: pc.agents.join(' · '), action: () => {} }, { label: 'folders', detail: `${store.data.trusted_folders.filter(f => f.pc_id === pc.id).length} trusted`, action: () => ui.menu('trusted folders', store.data.trusted_folders.filter(f => f.pc_id === pc.id).map(f => ({ label: String(f.path), action: () => {} }))) }, { label: 'forget this pc', icon: 'drop', destructive: true, action: () => { void ui.confirm({ title: `forget ${pc.name}?`, body: 'it leaves your account. its chats stay saved and readable. to send to it again, pair by scanning its code.', keep: 'keep it', action: 'forget' }).then(ok => { if (ok) void store.mutate('pcs', 'delete', { id: pc.id }); }); } }])} /></>}>
    {!pc ? <View style={{ paddingTop: 110, alignItems: 'center', gap: 18 }}><View style={{ width: 72, height: 72, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.edge, borderRadius: 22, alignItems: 'center', justifyContent: 'center' }}><Icon name="desk" size={32} /></View><Text size={20} weight="semibold">pair with your pc</Text><Text size={14.5} color={colors.secondary} style={{ lineHeight: 22, textAlign: 'center' }}>open brief on the pc, go to this pc from its tray, and scan the code it shows.</Text><Button label="scan the code" tone="live" onPress={() => { void requestPermission().then(result => { if (result.granted) setPairing('scan'); }); }} /><Button label="or type the code instead" tone="ghost" onPress={() => setPairing('type')} /></View> : <><View style={{ padding: 16, backgroundColor: colors.panel, borderRadius: 20, gap: 10 }}><Text weight="semibold">{pc.name}</Text><Text mono size={12} color={isOnline(pc) ? colors.live : colors.muted}>{isOnline(pc) ? 'online' : 'offline'} · {pc.platform} · {pc.agents.length} agents</Text><View style={{ flexDirection: 'row', gap: 6 }}>{Array.from({ length: pc.slots }, (_, i) => <View key={i} style={{ width: 22, height: 8, borderRadius: 4, backgroundColor: store.data.chats.filter(c => c.pc_id === pc.id && c.state === 'running').length > i ? colors.live : colors.selected }} />)}</View></View><Text mono muted size={12}>jobs</Text>{store.data.chats.filter(c => c.pc_id === pc.id && ['running','queued','needs_you'].includes(c.state)).map(c => <View key={c.id} style={{ paddingVertical: 12 }}><Text>{c.title}</Text><Text mono muted size={12}>{c.agent} · {c.state} · {c.step}</Text></View>)}<Text mono muted size={12}>folders</Text>{store.data.trusted_folders.filter(f => f.pc_id === pc.id).map(f => <View key={String(f.id)} style={{ paddingVertical: 12 }}><Text mono size={13}>{String(f.path)}</Text><Text mono muted size={12}>trusted on {pc.name}</Text></View>)}</>}
    {pairing === 'type' && <Sheet title="type the code" onClose={() => setPairing(null)}><Text muted>the six characters under the code on the pc</Text><Field accessibilityLabel="six character pairing code" autoCapitalize="characters" maxLength={6} value={code} onChangeText={setCode} style={{ fontSize: 22, letterSpacing: 8 }} /><Button label="pair" tone="live" busy={busy} disabled={code.length !== 6} onPress={() => { void pair(code); }} /></Sheet>}
    {pairing === 'scan' && permission?.granted && <Sheet title="point at the code in brief's tray on your pc" onClose={() => setPairing(null)}><CameraView style={{ height: 300, borderRadius: 26 }} barcodeScannerSettings={{ barcodeTypes: ['qr'] }} onBarcodeScanned={busy ? undefined : ({ data }) => { const match = /^brief:\/\/pair\?code=([A-Z0-9]{6})$/i.exec(data); if (match) void pair(match[1]!); }} /><Button label="type the code instead" tone="ghost" onPress={() => setPairing('type')} /></Sheet>}
  </Page>;
}
