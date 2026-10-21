import { useState } from 'react';
import * as Crypto from 'expo-crypto';
import { Sheet } from '../../ui/Sheet';
import { Field } from '../../ui/Field';
import { Button } from '../../ui/Button';
import { Text } from '../../ui/Text';
import { FilingChips } from './FilingChips';
import { useData } from '../data/DataProvider';
import { useUI } from '../../ui/UIProvider';
import type { Kind } from '../../lib/model';
import { useDraft } from '../data/useDraft';

export function QuickCaptureSheet({ onClose }: { onClose: () => void }) {
  const store = useData(); const ui = useUI(); const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useDraft('quick', { text: '', projectIds: [] as string[], kind: 'idea' as Kind });
  const drop = async () => {
    setBusy(true);
    try { const now = new Date().toISOString(); const id = Crypto.randomUUID(); await store.mutate('briefs', 'upsert', { id, text: draft.text.trim(), kind: draft.kind, project_id: draft.projectIds[0] ?? null, state: 'open', importance: 'normal', archived: false, position: 0, created_at: now, updated_at: now }); setDraft({ ...draft, text: '' }); onClose(); ui.toast({ text: 'dropped', tone: 'undo', undo: () => { void store.mutate('briefs', 'delete', { id }); } }); }
    catch (err) { ui.toast({ text: String(err), tone: 'error' }); } finally { setBusy(false); }
  };
  return <Sheet title="into brief" onClose={onClose}><Field accessibilityLabel="quick dump" placeholder="what just hit you?" multiline autoFocus value={draft.text} onChangeText={text => setDraft({ ...draft, text })} style={{ minHeight: 100, fontSize: 21, borderRadius: 18 }} /><FilingChips projectIds={draft.projectIds} kind={draft.kind} onProjects={projectIds => setDraft({ ...draft, projectIds })} onKind={kind => setDraft({ ...draft, kind })} /><Text mono muted size={12}>nothing picked lands in to brief</Text><Button label="drop" tone="live" busy={busy} disabled={!draft.text.trim()} onPress={() => { void drop(); }} /></Sheet>;
}
