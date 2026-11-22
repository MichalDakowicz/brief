import { useState } from 'react';
import * as Crypto from 'expo-crypto';
import { Sheet } from '../../ui/Sheet';
import { Field } from '../../ui/Field';
import { Button } from '../../ui/Button';
import { Text } from '../../ui/Text';
import { FilingChips } from './FilingChips';
import { useData, type Change } from '../data/DataProvider';
import { useUI } from '../../ui/UIProvider';
import { useDraft } from '../data/useDraft';
import { parseDump } from '../../lib/dump';
import { CaptureAttempt } from './captureAttempt';
import { captureChanges } from './captureChanges';
import { captureDefaults, completeCapture, type CaptureDraft } from './captureDraft';

export function QuickCaptureSheet({ onClose }: { onClose: () => void }) {
  const store = useData(); const ui = useUI(); const [busy, setBusy] = useState(false);
  const defaultKind = store.data.user_settings[0]?.default_kind ?? 'idea';
  const [stored, setDraft, ready] = useDraft<CaptureDraft>('quick', { text: '', projectIds: [], kind: defaultKind, explicitKind: false, picture: null });
  const draft = captureDefaults(stored, defaultKind);
  const [attempt] = useState(() => new CaptureAttempt<Change[]>());
  const drop = async () => {
    if (attempt.pending || !ready || !draft.text.trim()) return;
    setBusy(true);
    try {
      const changes = await attempt.run(JSON.stringify(draft), () => captureChanges(parseDump(draft.text, false), draft, store.userId, Crypto.randomUUID, new Date().toISOString()), changes => store.defer(changes, draft.projectIds.length > 1 ? `dropped to ${draft.projectIds.length} projects` : 'dropped'));
      if (changes) { setDraft(current => completeCapture(current, draft, { defaultKind, keepProject: store.data.user_settings[0]?.preferences.keepProject !== false })); onClose(); }
    }
    catch (err) { ui.toast({ text: String(err), tone: 'error' }); } finally { setBusy(false); }
  };
  return <Sheet capture title="dump" onClose={onClose}><Field accessibilityLabel="quick dump" placeholder="what just hit you?" multiline autoFocus editable={ready && !busy} value={draft.text} onChangeText={text => setDraft({ ...draft, text })} style={{ minHeight: 100, fontSize: 21, borderRadius: 18 }} /><FilingChips projectIds={draft.projectIds} kind={draft.kind} onProjects={projectIds => setDraft({ ...draft, projectIds })} onKind={kind => setDraft({ ...draft, kind, explicitKind: true })} /><Text mono muted size={12}>nothing picked lands in to brief</Text><Button label={draft.projectIds.length === 1 ? `drop into ${store.data.projects.find(project => project.id === draft.projectIds[0])?.name ?? 'project'}` : 'drop'} icon="dump" tone="live" busy={busy} disabled={!ready || !draft.text.trim()} onPress={() => { void drop(); }} /></Sheet>;
}
