import { View, TextInput, Pressable, StyleSheet, Image } from 'react-native';
import { useState } from 'react';
import * as Crypto from 'expo-crypto';
import { useData, type Change } from '../data/DataProvider';
import { useDraft } from '../data/useDraft';
import { useNavigation } from '../navigation/Navigation';
import { colors, fonts } from '../../design/tokens';
import { Text } from '../../ui/Text';
import { IconButton } from '../../ui/IconButton';
import { Button } from '../../ui/Button';
import { Page } from '../../ui/Page';
import { FilingChips } from './FilingChips';
import { BriefRow } from '../briefs/BriefRow';
import { useBriefActions } from '../briefs/useBriefActions';
import { useUI } from '../../ui/UIProvider';
import { parseDump, guessKind } from '../../lib/dump';
import type { Kind } from '../../lib/model';
import { pickPicture } from '../briefs/useMedia';

export function DumpScreen({ raw, projectId }: { raw: boolean; projectId?: string }) {
  const store = useData(); const nav = useNavigation(); const ui = useUI(); const actions = useBriefActions();
  const [draft, setDraft, ready] = useDraft(`dump:${projectId ?? 'home'}`, { text: '', projectIds: projectId ? [projectId] : [] as string[], kind: store.data.user_settings[0]?.default_kind ?? 'idea' as Kind, explicitKind: false, picture: null as { base64: string; mime: string; name: string } | null });
  const [busy, setBusy] = useState(false); const [held, setHeld] = useState<string[]>([]);
  const parsed = parseDump(draft.text, raw);
  const drop = async () => {
    if (!parsed.length || busy) return;
    setBusy(true);
    try {
      const now = new Date().toISOString(); const changes: Change[] = []; const ids: string[] = [];
      for (const item of parsed) for (const target of draft.projectIds.length ? draft.projectIds : [null]) {
        const id = Crypto.randomUUID(); ids.push(id);
        changes.push({ table: 'briefs', verb: 'upsert', row: { id, text: item.text, kind: draft.kind, project_id: target, state: 'open', importance: 'normal', archived: false, position: 0, agent: null, created_at: now, updated_at: now } });
        item.notes.forEach((text, position) => changes.push({ table: 'brief_lines', verb: 'upsert', row: { id: Crypto.randomUUID(), brief_id: id, text, source: 'user', position, created_at: now } }));
        if (draft.picture) {
          const mediaId = Crypto.randomUUID(); const path = `${store.userId}/${mediaId}`;
          changes.push({ table: 'attachments', verb: 'upsert', row: { id: mediaId, brief_id: id, chat_id: null, storage_path: path, name: draft.picture.name, mime_type: draft.picture.mime, size_bytes: Math.ceil(draft.picture.base64.length * .75) }, upload: { base64: draft.picture.base64, path, mime: draft.picture.mime } });
        }
      }
      if (changes.length > 100) throw new Error('drop fewer lines at once');
      await store.transact(changes); setDraft({ ...draft, text: '', picture: null, projectIds: store.data.user_settings[0]?.preferences.keepProject ? draft.projectIds : projectId ? [projectId] : [] });
      ui.toast({ text: draft.projectIds.length === 1 ? `filed to ${store.data.projects.find(p => p.id === draft.projectIds[0])?.name}` : 'dropped', tone: 'undo', undo: () => { void store.transact(ids.map(id => ({ table: 'briefs', verb: 'delete', row: { id } }))); } });
    } catch (err) { ui.toast({ text: String(err), tone: 'error' }); }
    finally { setBusy(false); }
  };
  const lately = store.data.briefs.filter(b => !projectId || b.project_id === projectId).sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 20);
  return <Page><View style={{ flexDirection: 'row', justifyContent: 'flex-end' }}><Pressable accessibilityRole="button" accessibilityLabel="you and settings" onPress={() => nav.go({ screen: 'settings' })} style={styles.avatar}><Text size={14}>m</Text></Pressable></View>
    <TextInput accessibilityLabel="what just hit you?" accessibilityHint={raw ? 'return adds a brief' : 'return adds a note'} placeholder={raw ? 'one thought per line' : 'what just hit you?'} placeholderTextColor={colors.quiet} multiline selectionColor={colors.live} value={draft.text} editable={ready} onChangeText={text => setDraft({ ...draft, text, kind: draft.explicitKind || store.data.user_settings[0]?.preferences.guessKind === false ? draft.kind : guessKind(text) === 'idea' ? store.data.user_settings[0]?.default_kind ?? 'idea' : guessKind(text) })} style={styles.input} />
    {draft.picture && <Pressable accessibilityRole="button" accessibilityLabel="remove picture from draft" onPress={() => setDraft({ ...draft, picture: null })}><Image source={{ uri: `data:${draft.picture.mime};base64,${draft.picture.base64}` }} style={{ width: 96, height: 96, borderRadius: 16 }} /></Pressable>}
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><IconButton name="picture" label="add picture" onPress={() => { void pickPicture().then(asset => { if (asset?.base64) setDraft({ ...draft, picture: { base64: asset.base64, mime: asset.mimeType ?? 'image/jpeg', name: asset.fileName ?? 'picture.jpg' } }); }).catch(err => ui.toast({ text: String(err), tone: 'error' })); }} style={{ backgroundColor: colors.panel }} /><Text mono muted size={13} style={{ flex: 1 }}>{raw ? 'return · new brief' : 'return · new note'}</Text><Button label={raw && parsed.length > 1 ? `drop ${parsed.length}` : 'drop'} icon="dump" tone="live" disabled={!parsed.length || !ready} busy={busy} onPress={() => { void drop(); }} style={{ minHeight: 44, paddingVertical: 8 }} /></View>
    <FilingChips projectIds={draft.projectIds} kind={draft.kind} onProjects={projectIds => setDraft({ ...draft, projectIds })} onKind={kind => setDraft({ ...draft, kind, explicitKind: true })} />
    <Text mono muted size={12} style={{ marginTop: 12 }}>lately</Text>
    {!lately.length && <Text mono muted size={13}>what hits you lands here</Text>}{lately.map(b => <BriefRow key={b.id} brief={b} lately held={held.includes(b.id)} onHold={() => setHeld(old => old.includes(b.id) ? old.filter(id => id !== b.id) : [...old, b.id])} onMenu={() => actions.menu(b)} />)}
    {!!held.length && <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}><Button label={`send ${held.length}`} onPress={() => nav.go({ screen: 'new-chat', briefIds: held })} tone="live" /><Button label="copy" onPress={() => { void actions.copy(lately.filter(b => held.includes(b.id))); }} /><Button label="drop" onPress={() => { void actions.drop(lately.filter(b => held.includes(b.id))); setHeld([]); }} tone="rose" /><IconButton name="close" label="clear held" onPress={() => setHeld([])} /></View>}
  </Page>;
}
const styles = StyleSheet.create({ avatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.plate, alignItems: 'center', justifyContent: 'center' }, input: { minHeight: 190, paddingTop: 28, paddingBottom: 16, fontFamily: fonts.medium, fontSize: 24, lineHeight: 31, color: colors.text, textAlignVertical: 'top' } });
