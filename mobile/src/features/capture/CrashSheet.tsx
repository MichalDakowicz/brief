import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { briefSystem } from '../../../modules/brief-system';
import { Sheet } from '../../ui/Sheet';
import { Text } from '../../ui/Text';
import { Button } from '../../ui/Button';
import { useData } from '../data/DataProvider';
import { useUI } from '../../ui/UIProvider';

type Crash = { signature: string; stack: string; count: number; filedCount?: number; at: number };
export function CrashSheet() {
  const [crash, setCrash] = useState<Crash>(); const [native, setNative] = useState(false); const [later, setLater] = useState(false); const [stack, setStack] = useState(false); const store = useData(); const ui = useUI();
  useEffect(() => { void (async () => {
    const raw = await AsyncStorage.getItem('brief:crash'); const nativeRaw = await briefSystem?.readCrash();
    const nativeCrash = nativeRaw ? JSON.parse(nativeRaw) as Crash : undefined;
    const value = nativeCrash && (nativeCrash.filedCount ?? 0) < nativeCrash.count ? nativeCrash : raw ? JSON.parse(raw) as Crash : undefined;
    if (value && (value.filedCount ?? 0) < value.count) { setCrash(value); setNative(value === nativeCrash); }
  })(); }, []);
  if (!crash || later) return null;
  const file = async () => {
    const hash = crash.signature.slice(0, 32); const id = `${hash.slice(0,8)}-${hash.slice(8,12)}-4${hash.slice(13,16)}-8${hash.slice(17,20)}-${hash.slice(20)}`; const now = new Date().toISOString();
    const exists = store.data.briefs.some(b => b.id === id);
    await store.transact([{ table: 'briefs', verb: exists ? 'update' : 'upsert', row: exists ? { id, text: `brief crashed ${crash.count} times` } : { id, text: `brief crashed ${crash.count} times`, kind: 'glitch', state: 'open', importance: 'normal', archived: false, project_id: store.data.projects.find(p => p.name.toLowerCase() === 'brief')?.id ?? null, created_at: now, updated_at: now } }, { table: 'brief_lines', verb: 'upsert', row: { id: id.slice(0,-1) + (id.endsWith('0') ? '1' : '0'), brief_id: id, text: `${Platform.OS} · ${__DEV__ ? 'dev build' : '0.1.0'}\n${crash.stack}`, source: 'user', created_at: now } }]);
    if (native) await briefSystem?.clearCrash(); else await AsyncStorage.setItem('brief:crash', JSON.stringify({ ...crash, filedCount: crash.count }));
    setCrash(undefined); ui.toast({ text: 'filed as a glitch' });
  };
  return <Sheet title={`brief crashed ${crash.count} times`} onClose={() => setLater(true)}><Text mono muted size={12}>{__DEV__ ? 'dev build' : 'brief 0.1.0'} · {Platform.OS}</Text><Text muted>nothing leaves the phone until you file.</Text><Button label="stack" onPress={() => setStack(!stack)} />{stack && <Text mono selectable size={11.5}>{crash.stack}</Text>}<Button label="later" onPress={() => setLater(true)} /><Button label="file it as a glitch" tone="live" onPress={() => { void file().catch(err => ui.toast({ text: String(err), tone: 'error' })); }} /></Sheet>;
}
