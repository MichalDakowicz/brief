import { useEffect, useState } from 'react';
import { Platform, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { briefSystem } from '../../../modules/brief-system';
import { Sheet } from '../../ui/Sheet';
import { Text } from '../../ui/Text';
import { Button } from '../../ui/Button';
import { useData } from '../data/DataProvider';
import { useUI } from '../../ui/UIProvider';

type Crash = { signature: string; stack: string; count: number; filedCount?: number; at: number };
export function CrashSheet() {
  const [busy, setBusy] = useState(false); const [includeStack, setIncludeStack] = useState(true);
  const [crash, setCrash] = useState<Crash>(); const [native, setNative] = useState(false); const [later, setLater] = useState(false); const [stack, setStack] = useState(false); const store = useData(); const ui = useUI();
  useEffect(() => { void (async () => {
    const raw = await AsyncStorage.getItem('brief:crash'); const nativeRaw = await briefSystem?.readCrash();
    const nativeCrash = nativeRaw ? JSON.parse(nativeRaw) as Crash : undefined;
    const value = nativeCrash && (nativeCrash.filedCount ?? 0) < nativeCrash.count ? nativeCrash : raw ? JSON.parse(raw) as Crash : undefined;
    if (value && (value.filedCount ?? 0) < value.count) { setTimeout(() => { setCrash(value); setNative(value === nativeCrash); }, 400); }
  })(); }, []);
  if (!crash || later) return null;
  const file = async () => {
    if (busy) return;
    const hash = crash.signature.slice(0, 32); const id = `${hash.slice(0,8)}-${hash.slice(8,12)}-4${hash.slice(13,16)}-8${hash.slice(17,20)}-${hash.slice(20)}`; const now = new Date().toISOString();
    const exists = store.data.briefs.some(b => b.id === id);
    await store.transact([{ table: 'briefs', verb: exists ? 'update' : 'upsert', row: exists ? { id, text: `brief crashed ${crash.count} times` } : { id, text: `brief crashed ${crash.count} times`, kind: 'glitch', state: 'open', importance: 'normal', archived: false, project_id: store.data.projects.find(p => p.name.toLowerCase() === 'brief')?.id ?? null, created_at: now, updated_at: now } }, { table: 'brief_lines', verb: 'upsert', row: { id: id.slice(0,-1) + (id.endsWith('0') ? '1' : '0'), brief_id: id, text: `${Platform.OS} · ${__DEV__ ? 'dev build' : '0.1.0'}\n${includeStack ? crash.stack : ''}`, source: 'user', created_at: now } }]);
    if (native) await briefSystem?.clearCrash(); else await AsyncStorage.setItem('brief:crash', JSON.stringify({ ...crash, filedCount: crash.count }));
    setCrash(undefined); ui.toast({ text: 'filed as a glitch' });
  };
  return <Sheet title={`brief crashed ${crash.count} times`} onClose={() => setLater(true)}><View style={{ alignSelf: 'flex-start', minHeight: 22, paddingHorizontal: 8, borderRadius: 11, borderWidth: 1, borderColor: __DEV__ ? '#FBBF2473' : '#33373E', justifyContent: 'center' }}><Text mono size={11} color={__DEV__ ? '#FBBF24' : '#9B9FA6'}>{__DEV__ ? 'dev build' : 'brief 0.1.0'} · {Platform.OS}</Text></View><Text muted>nothing leaves the phone until you file.</Text><Button label={includeStack ? '✓ stack trace' : 'stack trace'} onPress={() => setIncludeStack(!includeStack)} /><Button label="show stack" onPress={() => setStack(!stack)} />{stack && <Text mono selectable size={11.5} style={{ padding: 14, borderRadius: 14, backgroundColor: '#16181B' }}>{crash.stack}</Text>}<View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}><Button label="later" disabled={busy} onPress={() => setLater(true)} style={{ flexGrow: 1, minHeight: 50 }} /><Button label="file it as a glitch" tone="live" busy={busy} onPress={() => { setBusy(true); void file().catch(err => ui.toast({ text: String(err), tone: 'error' })).finally(() => setBusy(false)); }} style={{ flexGrow: 1, minHeight: 50 }} /></View></Sheet>;
}
