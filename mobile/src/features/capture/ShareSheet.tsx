import { useState } from 'react';
import { Image } from 'react-native';
import { useShares } from './IncomingShares';
import { useData, type Change } from '../data/DataProvider';
import { Sheet } from '../../ui/Sheet';
import { Field } from '../../ui/Field';
import { Button } from '../../ui/Button';
import { Text } from '../../ui/Text';
import { FilingChips } from './FilingChips';
import { useUI } from '../../ui/UIProvider';
import * as Crypto from 'expo-crypto';
import type { Kind } from '../../lib/model';

export function ShareSheet() {
  const shares = useShares(); const share = shares.queue[0]; const store = useData(); const ui = useUI();
  const [text, setText] = useState(share?.text ?? ''); const [projectIds, setProjects] = useState<string[]>([]); const [kind, setKind] = useState<Kind>('idea'); const [busy, setBusy] = useState(false); const [later, setLater] = useState(false);
  if (!share || later) return null;
  const drop = async () => {
    setBusy(true);
    try {
      const now = new Date().toISOString(); const id = share.id;
      const changes: Change[] = [{ table: 'briefs', verb: 'upsert', row: { id, text: text.trim() || 'picture', project_id: projectIds[0] ?? null, kind, state: 'open', importance: 'normal', archived: false, created_at: now, updated_at: now } }];
      if (share.base64) { const mediaId = Crypto.randomUUID(); const path = `${store.userId}/${mediaId}`; changes.push({ table: 'attachments', verb: 'upsert', row: { id: mediaId, brief_id: id, chat_id: null, storage_path: path, name: 'shared picture', mime_type: share.mime, size_bytes: Math.ceil(share.base64.length * .75) }, upload: { base64: share.base64, mime: share.mime!, path } }); }
      await store.transact(changes); await shares.remove(share.id); ui.toast({ text: 'dropped', tone: 'undo', undo: () => { void store.mutate('briefs', 'delete', { id }); } });
    } catch (err) { ui.toast({ text: String(err), tone: 'error' }); } finally { setBusy(false); }
  };
  return <Sheet title={`into brief · 1 of ${shares.queue.length}`} onClose={() => setLater(true)}>{share.base64 && <Image source={{ uri: `data:${share.mime};base64,${share.base64}` }} style={{ height: 150, borderRadius: 18 }} />}<Field accessibilityLabel="shared thought" multiline value={text} onChangeText={setText} style={{ minHeight: 100, fontSize: 21 }} /><FilingChips projectIds={projectIds} onProjects={setProjects} kind={kind} onKind={setKind} /><Text mono muted size={12}>offline drops sync later</Text><Button label="drop" tone="live" busy={busy} disabled={!text.trim() && !share.base64} onPress={() => { void drop(); }} /></Sheet>;
}
