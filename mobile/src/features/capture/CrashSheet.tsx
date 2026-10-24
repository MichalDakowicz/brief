import { useState } from 'react';
import { Platform, View } from 'react-native';
import { Sheet } from '../../ui/Sheet';
import { Text } from '../../ui/Text';
import { Button } from '../../ui/Button';
import { useData } from '../data/DataProvider';
import { useUI } from '../../ui/UIProvider';
import { crashRepository, useCrashPrompt } from './useCrashPrompt';

export function CrashSheet({ enabled = true, repository = crashRepository }: { enabled?: boolean; repository?: typeof crashRepository }) {
  const [busy, setBusy] = useState(false); const [includeStack, setIncludeStack] = useState(true);
  const [stack, setStack] = useState(false); const store = useData(); const ui = useUI();
  const prompt = useCrashPrompt(enabled, repository); const crash = prompt.crash?.report;
  if (!crash) return null;
  const file = async () => {
    if (busy) return;
    const hash = crash.signature.slice(0, 32); const id = `${hash.slice(0,8)}-${hash.slice(8,12)}-4${hash.slice(13,16)}-8${hash.slice(17,20)}-${hash.slice(20)}`; const now = new Date().toISOString();
    const exists = store.data.briefs.some(b => b.id === id);
    await store.transact([{ table: 'briefs', verb: exists ? 'update' : 'upsert', row: exists ? { id, text: `brief crashed ${crash.count} times` } : { id, text: `brief crashed ${crash.count} times`, kind: 'glitch', state: 'open', importance: 'normal', archived: false, project_id: store.data.projects.find(p => p.name.toLowerCase() === 'brief')?.id ?? null, created_at: now, updated_at: now } }, { table: 'brief_lines', verb: 'upsert', row: { id: id.slice(0,-1) + (id.endsWith('0') ? '1' : '0'), brief_id: id, text: `${Platform.OS} · ${development ? 'dev build' : version}\n${includeStack ? crash.stack : ''}`, source: 'user', created_at: now } }]);
    await prompt.acknowledge('filed'); ui.toast({ text: 'filed as a glitch' });
  };
  const development = crash.development ?? __DEV__; const version = crash.version ?? prompt.context?.version ?? 'unknown';
  return <Sheet title={`brief crashed ${crash.count} times`} onClose={prompt.dismiss}><View style={{ alignSelf: 'flex-start', minHeight: 22, paddingHorizontal: 8, borderRadius: 11, borderWidth: 1, borderColor: development ? '#FBBF2473' : '#33373E', justifyContent: 'center' }}><Text mono size={11} color={development ? '#FBBF24' : '#9B9FA6'}>{development ? 'dev build' : `brief ${version}`} · {Platform.OS}</Text></View><Text muted>nothing leaves the phone until you file.</Text><Button label={includeStack ? '✓ stack trace' : 'stack trace'} onPress={() => setIncludeStack(!includeStack)} /><Button label="show stack" onPress={() => setStack(!stack)} />{stack && <Text mono selectable size={11.5} style={{ padding: 14, borderRadius: 14, backgroundColor: '#16181B' }}>{crash.stack}</Text>}<View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}><Button label="later" disabled={busy} onPress={prompt.dismiss} style={{ flexGrow: 1, minHeight: 50 }} /><Button label="file it as a glitch" tone="live" busy={busy} onPress={() => { setBusy(true); void file().catch(err => ui.toast({ text: String(err), tone: 'error' })).finally(() => setBusy(false)); }} style={{ flexGrow: 1, minHeight: 50 }} /></View></Sheet>;
}
