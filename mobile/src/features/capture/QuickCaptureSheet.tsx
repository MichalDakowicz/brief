import { useEffect, useRef, useState } from 'react';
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
  const [stored, setDraft, ready, complete] = useDraft<CaptureDraft>('quick', { text: '', projectIds: [], kind: defaultKind, explicitKind: false, picture: null });
  const draft = captureDefaults(stored, defaultKind);
  const [attempt] = useState(() => new CaptureAttempt<Change[]>());
  const completing = useRef(false);
  const dismissRequested = useRef(false);
  const mounted = useRef(false);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  const drop = async () => {
    if (completing.current || !ready || !draft.text.trim()) return;
    completing.current = true;
    setBusy(true);
    let close = false;
    try {
      const changes = await attempt.run(JSON.stringify(draft), () => captureChanges(parseDump(draft.text, false), draft, store.userId, Crypto.randomUUID, new Date().toISOString()), changes => store.defer(changes, draft.projectIds.length > 1 ? `dropped to ${draft.projectIds.length} projects` : 'dropped', true));
      if (changes) {
        close = await complete(current => completeCapture(current, draft, { defaultKind, keepProject: store.data.user_settings[0]?.preferences.keepProject === true }));
      }
    }
    catch (err) { if (mounted.current) ui.toast({ text: String(err), tone: 'error' }); }
    finally {
      completing.current = false;
      if (mounted.current) {
        if (close || dismissRequested.current) onClose();
        else setBusy(false);
      }
    }
  };
  const dismiss = () => {
    if (completing.current) dismissRequested.current = true;
    else onClose();
  };
  return <Sheet capture title="dump" onClose={dismiss}><Field accessibilityLabel="quick dump" placeholder="what just hit you?" multiline autoFocus editable={ready && !busy} value={draft.text} onChangeText={text => setDraft(current => ({ ...captureDefaults(current, defaultKind), text }))} style={{ minHeight: 100, fontSize: 21, borderRadius: 18 }} /><FilingChips projectIds={draft.projectIds} kind={draft.kind} onProjects={projectIds => setDraft(current => ({ ...captureDefaults(current, defaultKind), projectIds }))} onKind={kind => setDraft(current => ({ ...current, kind, explicitKind: true }))} /><Text mono muted size={12}>nothing picked lands in to brief</Text><Button label={draft.projectIds.length === 1 ? `drop into ${store.data.projects.find(project => project.id === draft.projectIds[0])?.name ?? 'project'}` : 'drop'} icon="dump" tone="live" busy={busy} disabled={!ready || !draft.text.trim()} onPress={() => { void drop(); }} /></Sheet>;
}
