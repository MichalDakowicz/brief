import { captureDropLabel, visual } from '@brief/ui';
import { View, Pressable, StyleSheet } from 'react-native';
import { useState } from 'react';
import * as Crypto from 'expo-crypto';
import { useData, type Change } from '../data/DataProvider';
import { useDraft } from '../data/useDraft';
import { useNavigation } from '../navigation/Navigation';
import { colors } from '../../design/tokens';
import { Text } from '../../ui/Text';
import { IconButton } from '../../ui/IconButton';
import { Button } from '../../ui/Button';
import { Page } from '../../ui/Page';
import { CaptureInput } from './CaptureInput';
import { FilingChips } from './FilingChips';
import { BriefRow } from '../briefs/BriefRow';
import { useBriefActions } from '../briefs/useBriefActions';
import { useUI } from '../../ui/UIProvider';
import { parseDump, guessKind } from '../../lib/dump';
import { usePicturePicker } from '../briefs/PictureProvider';
import { DraftPicture } from './DraftPicture';
import { draftPhoto } from '../../lib/draftPicture';
import { captureDefaults, completeCapture, type CaptureDraft } from './captureDraft';
import { CaptureAttempt } from './captureAttempt';
import { captureChanges } from './captureChanges';

export function DumpScreen({ raw, projectId, onRawChange }: { raw: boolean; projectId?: string; onRawChange?: (raw: boolean) => void }) {
  const store = useData(); const nav = useNavigation(); const ui = useUI(); const actions = useBriefActions();
  const pickPicture = usePicturePicker();
  const defaultKind = store.data.user_settings[0]?.default_kind ?? 'idea';
  const [stored, setDraft, ready] = useDraft<CaptureDraft>(`dump:${projectId ?? 'home'}`, { text: '', projectIds: projectId ? [projectId] : [], kind: defaultKind, explicitKind: false, picture: null });
  const draft = captureDefaults(stored, defaultKind);
  const [attempt] = useState(() => new CaptureAttempt<Change[]>());
  const [selection, setSelection] = useState({ start: 0, end: 0 }); const [pasteCount, setPasteCount] = useState(0);
  const [busy, setBusy] = useState(false); const [held, setHeld] = useState<string[]>([]);
  const parsed = parseDump(draft.text.trim() || draft.picture?.name || '', raw);
  const guess = (text: string) => {
    const kind = guessKind(text);
    return kind === 'idea' ? defaultKind : kind;
  };
  const canGuess = store.data.user_settings[0]?.preferences.guessKind !== false;
  const drop = async () => {
    if (!parsed.length || !ready || attempt.pending) return;
    setBusy(true);
    try {
      const changes = await attempt.run(JSON.stringify({ draft, raw }), () => captureChanges(parsed, draft, store.userId, Crypto.randomUUID, new Date().toISOString()), changes => store.defer(changes, draft.projectIds.length === 1 ? `filed to ${store.data.projects.find(p => p.id === draft.projectIds[0])?.name ?? 'project'}` : 'dropped'));
      if (changes) setDraft(current => completeCapture(current, draft, { defaultKind, keepProject: store.data.user_settings[0]?.preferences.keepProject !== false, projectId }));
    } catch (err) { ui.toast({ text: String(err), tone: 'error' }); }
    finally { setBusy(false); }
  };
  const lately = store.data.briefs.filter(b => !b.archived && (!projectId || b.project_id === projectId)).sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 20);
  const toolbar = held.length ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}><Button label={`send ${held.length}`} onPress={() => nav.go({ screen: 'new-chat', briefIds: held })} tone="live" /><Button label="copy" onPress={() => { void actions.copy(lately.filter(b => held.includes(b.id))); }} /><Button label="drop" onPress={() => { void actions.drop(lately.filter(b => held.includes(b.id))); setHeld([]); }} tone="rose" /><IconButton name="close" label="clear held" onPress={() => setHeld([])} /></View> : undefined;
  return <Page footer={toolbar}><View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 36 }}>{!!pasteCount && !raw && <Text mono size={12} color={colors.live} onPress={() => { onRawChange?.(true); setPasteCount(0); }}>split into {pasteCount} briefs?</Text>}<Pressable accessibilityRole="button" accessibilityLabel="you and settings" onPress={() => nav.go({ screen: 'settings' })} style={[styles.avatar, { marginLeft: 'auto' }]}><Text size={14}>{String(store.data.profiles[0]?.display_name || 'you')[0]?.toLowerCase()}</Text></Pressable></View>
    <CaptureInput value={draft.text} raw={raw} editable={ready} onSelection={setSelection} onPasteLines={setPasteCount} onChange={text => { setPasteCount(0); setDraft({ ...draft, text, kind: draft.explicitKind || !canGuess ? draft.kind : guess(text) }); }} />
    {draft.picture && <DraftPicture picture={draft.picture} onChange={picture => setDraft({ ...draft, picture })} />}
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><IconButton name="picture" label="add picture" onPress={() => { void pickPicture().then(asset => { if (asset?.base64) setDraft(current => ({ ...current, picture: draftPhoto(asset) })); }).catch(err => ui.toast({ text: String(err), tone: 'error' })); }} style={{ backgroundColor: colors.panel }} />{selection.end > selection.start ? <View style={{ flex: 1, flexDirection: 'row', gap: 4 }}>{['**', '*'].map(mark => <Button key={mark} label={mark === '**' ? 'B' : 'I'} onPress={() => { const { start, end } = selection; setDraft({ ...draft, text: draft.text.slice(0, start) + mark + draft.text.slice(start, end) + mark + draft.text.slice(end) }); setSelection({ start: 0, end: 0 }); }} style={{ minHeight: 36, paddingVertical: 4, paddingHorizontal: 12 }} />)}</View> : <Text mono muted size={13} style={{ flex: 1 }}>{raw ? 'return · next brief' : 'return · new note'}</Text>}<Button label={captureDropLabel(raw ? parsed.length : 1, busy)} icon="dump" tone="live" disabled={busy || !parsed.length || !ready} busy={busy} onPress={() => { void drop(); }} style={{ minHeight: visual.dropHeight, gap: visual.dropGap, paddingVertical: 8 }} /></View>
    <FilingChips guessed={!draft.explicitKind && !!draft.text.trim() && canGuess} projectIds={draft.projectIds} kind={draft.explicitKind || draft.text.trim() ? draft.kind : undefined} onProjects={projectIds => setDraft({ ...draft, projectIds })} onKind={kind => setDraft(current => current.explicitKind && kind === current.kind ? { ...current, kind: canGuess ? guess(current.text) : defaultKind, explicitKind: false } : { ...current, kind, explicitKind: true })} />
    <Text mono muted size={12} style={{ marginTop: 12 }}>lately</Text>
    {!lately.length && <View style={{ paddingVertical: 30, gap: 6 }}><Text size={16}>nothing caught yet</Text><Text mono muted size={12}>type above · drop when it&apos;s in</Text></View>}{lately.map(b => <BriefRow key={b.id} brief={b} lately selecting={!!held.length} held={held.includes(b.id)} onHold={() => setHeld(old => old.includes(b.id) ? old.filter(id => id !== b.id) : [...old, b.id])} onMenu={() => actions.menu(b)} />)}
    {lately.length === 20 && <Text mono muted size={12}>older briefs live in projects and the inbox</Text>}

  </Page>;
}
const styles = StyleSheet.create({ avatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.plate, alignItems: 'center', justifyContent: 'center' } });
