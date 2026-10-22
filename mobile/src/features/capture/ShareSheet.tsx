import { useState } from 'react';
import { Image, Linking, Pressable, Switch, View } from 'react-native';
import { useShares } from './IncomingShares';
import { useData, type Change } from '../data/DataProvider';
import { useDraft } from '../data/useDraft';
import { useNavigation } from '../navigation/Navigation';
import { Sheet } from '../../ui/Sheet';
import { Field } from '../../ui/Field';
import { Button } from '../../ui/Button';
import { Text } from '../../ui/Text';
import { FilingChips } from './FilingChips';
import { useUI } from '../../ui/UIProvider';
import * as Crypto from 'expo-crypto';
import { guessKind } from '../../lib/dump';
import { colors, fonts } from '../../design/tokens';

export function ShareSheet() {
  const shares = useShares(); const share = shares.queue[0]; const store = useData(); const ui = useUI(); const nav = useNavigation();
  const [draft, setDraft, ready] = useDraft(`share:${share?.id ?? 'none'}`, { text: share?.text ?? '', projectIds: [] as string[], kind: guessKind(share?.text ?? ''), explicitKind: false, chat: false });
  const [busy, setBusy] = useState(false); const [later, setLater] = useState(false); const [editing, setEditing] = useState(false); const [uncertain, setUncertain] = useState(false);
  if (!share || later) return null;
  const drop = async () => {
    if (busy || !ready) return; setBusy(true);
    try {
      if (store.data.briefs.some(brief => brief.id === share.id)) { await shares.remove(share.id); return; }
      const now = new Date().toISOString(); const changes: Change[] = []; const ids: string[] = [];
      for (const [index, project_id] of (draft.projectIds.length ? draft.projectIds : [null]).entries()) {
        const hash = index ? await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `${share.id}:${project_id}`) : '';
        const id = index ? `${hash.slice(0,8)}-${hash.slice(8,12)}-4${hash.slice(13,16)}-8${hash.slice(17,20)}-${hash.slice(20,32)}` : share.id; ids.push(id);
        changes.push({ table: 'briefs', verb: 'upsert', row: { id, text: draft.text.trim() || 'picture', project_id, kind: draft.kind, state: 'open', importance: 'normal', archived: false, created_at: now, updated_at: now } });
        if (share.base64) { const path = `${store.userId}/${share.id}`; changes.push({ table: 'attachments', verb: 'upsert', row: { id, brief_id: id, chat_id: null, storage_path: path, name: 'shared picture', mime_type: share.mime, size_bytes: Math.ceil(share.base64.length * .75) }, upload: index ? undefined : { base64: share.base64, mime: share.mime!, path } }); }
      }
      await store.transact(changes); await shares.remove(share.id); ui.toast({ text: `dropped to ${draft.projectIds.length === 1 ? store.data.projects.find(project => project.id === draft.projectIds[0])?.name ?? 'project' : draft.projectIds.length > 1 ? `${draft.projectIds.length} projects` : 'brief'}`, tone: 'undo', undo: () => { void store.transact(ids.map(id => ({ table: 'briefs', verb: 'delete', row: { id } }))); } });
      if (draft.chat) nav.go({ screen: 'new-chat', briefIds: ids });
    } catch (err) { setUncertain(true); ui.toast({ text: String(err), tone: 'error' }); } finally { setBusy(false); }
  };
  const link = /https?:\/\/[^\s]+/.exec(draft.text)?.[0];
  return <Sheet capture inset={editing ? 10 : 0} title={`into brief${shares.queue.length > 1 ? ` · 1 of ${shares.queue.length}` : ''}`} onClose={() => setLater(true)}>
    {shares.queue.length > 1 && <View accessibilityLabel={`${shares.queue.length} shares waiting`} style={{ flexDirection: 'row', justifyContent: 'center', gap: 6 }}>{shares.queue.map((item, i) => <View key={item.id} style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: i ? colors.quiet : colors.live }} />)}</View>}
    {share.base64 && <Image source={{ uri: `data:${share.mime};base64,${share.base64}` }} accessibilityLabel="shared picture" style={{ height: 150, borderRadius: 18 }} />}
    <Field accessibilityLabel="shared thought" multiline value={draft.text} onFocus={() => setEditing(true)} onBlur={() => setEditing(false)} onChangeText={text => setDraft({ ...draft, text, kind: draft.explicitKind ? draft.kind : guessKind(text) })} editable={ready && !uncertain} style={{ minHeight: 100, fontSize: 21, fontFamily: fonts.medium, borderWidth: 0, borderRadius: 0, paddingHorizontal: 0, backgroundColor: 'transparent' }} />
    {link && !editing && <Pressable accessibilityRole="link" onPress={() => { void Linking.openURL(link); }} style={{ padding: 16, gap: 6, borderRadius: 16, backgroundColor: colors.panel }}><Text size={16}>{new URL(link).hostname}</Text><Text mono muted size={12}>{link}</Text></Pressable>}
    {uncertain && <Text color={colors.amber} size={13}>it may not have landed. your words and picks are kept, and trying again won’t make a second one.</Text>}
    {!editing && <><FilingChips projectIds={draft.projectIds} onProjects={projectIds => setDraft({ ...draft, projectIds })} kind={draft.kind} guessed={!draft.explicitKind} onKind={kind => setDraft({ ...draft, kind, explicitKind: true })} /><View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><View style={{ flex: 1, gap: 5 }}><Text size={15}>start a chat too</Text><Text mono muted size={11}>{draft.chat ? 'drops it, then opens a new chat' : 'only drops it; send it to an agent later from the brief'}</Text></View><Switch accessibilityLabel="start a chat too" value={draft.chat} onValueChange={chat => setDraft({ ...draft, chat })} trackColor={{ false: colors.selected, true: colors.live }} thumbColor={colors.text} /></View></>}
    <Button label={uncertain ? 'check it landed' : draft.chat ? 'drop + chat' : draft.projectIds.length === 1 ? `drop into ${store.data.projects.find(project => project.id === draft.projectIds[0])?.name ?? 'project'}` : 'drop'} icon="dump" tone="live" busy={busy} disabled={!ready || !draft.text.trim() && !share.base64} onPress={() => { void drop(); }} style={{ minHeight: 44, paddingVertical: 8 }} />
  </Sheet>;
}
