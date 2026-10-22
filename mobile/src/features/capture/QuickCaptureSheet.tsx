import { useState } from 'react';
import * as Crypto from 'expo-crypto';
import { Sheet } from '../../ui/Sheet';
import { Field } from '../../ui/Field';
import { Button } from '../../ui/Button';
import { Text } from '../../ui/Text';
import { FilingChips } from './FilingChips';
import { useData, type Change } from '../data/DataProvider';
import { useUI } from '../../ui/UIProvider';
import type { Kind } from '../../lib/model';
import { useDraft } from '../data/useDraft';
import { parseDump } from '../../lib/dump';

export function QuickCaptureSheet({ onClose }: { onClose: () => void }) {
  const store = useData(); const ui = useUI(); const [busy, setBusy] = useState(false);
  const [draft, setDraft, ready] = useDraft('quick', { text: '', projectIds: [] as string[], kind: 'idea' as Kind });
  const drop = async () => {
    if (busy || !ready || !draft.text.trim()) return;
    setBusy(true);
    try {
      const now = new Date().toISOString(); const thought = parseDump(draft.text, false)[0]!; const changes: Change[] = []; const ids: string[] = [];
      for (const project_id of draft.projectIds.length ? draft.projectIds : [null]) {
        const id = Crypto.randomUUID(); ids.push(id);
        changes.push({ table: 'briefs', verb: 'upsert', row: { id, text: thought.text, kind: draft.kind, project_id, state: 'open', importance: 'normal', archived: false, position: 0, created_at: now, updated_at: now } });
        thought.notes.forEach((text, position) => changes.push({ table: 'brief_lines', verb: 'upsert', row: { id: Crypto.randomUUID(), brief_id: id, text, position, source: 'user', created_at: now } }));
      }
      await store.transact(changes); setDraft({ ...draft, text: '' }); onClose();
      ui.toast({ text: ids.length > 1 ? `dropped to ${ids.length} projects` : 'dropped', tone: 'undo', undo: () => { void store.transact(ids.map(id => ({ table: 'briefs', verb: 'delete', row: { id } }))); } });
    }
    catch (err) { ui.toast({ text: String(err), tone: 'error' }); } finally { setBusy(false); }
  };
  return <Sheet capture title="dump" onClose={onClose}><Field accessibilityLabel="quick dump" placeholder="what just hit you?" multiline autoFocus editable={ready && !busy} value={draft.text} onChangeText={text => setDraft({ ...draft, text })} style={{ minHeight: 100, fontSize: 21, borderRadius: 18 }} /><FilingChips projectIds={draft.projectIds} kind={draft.kind} onProjects={projectIds => setDraft({ ...draft, projectIds })} onKind={kind => setDraft({ ...draft, kind })} /><Text mono muted size={12}>nothing picked lands in to brief</Text><Button label={draft.projectIds.length === 1 ? `drop into ${store.data.projects.find(project => project.id === draft.projectIds[0])?.name ?? 'project'}` : 'drop'} icon="dump" tone="live" busy={busy} disabled={!ready || !draft.text.trim()} onPress={() => { void drop(); }} /></Sheet>;
}
