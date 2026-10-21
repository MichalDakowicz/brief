import { useState } from 'react';
import { Image, Linking, Modal, Pressable, View } from 'react-native';
import * as Crypto from 'expo-crypto';
import { useData } from '../data/DataProvider';
import { useNavigation } from '../navigation/Navigation';
import { Page } from '../../ui/Page';
import { Text } from '../../ui/Text';
import { Button } from '../../ui/Button';
import { IconButton } from '../../ui/IconButton';
import { Field } from '../../ui/Field';
import { Sheet } from '../../ui/Sheet';
import { Chip } from '../../ui/Chip';
import { useUI } from '../../ui/UIProvider';
import { useBriefActions } from './useBriefActions';
import { FileSheet } from './FileSheet';
import { AnswerSheet } from './AnswerSheet';
import { kinds, age, stateLabels } from '../../lib/model';
import { colors } from '../../design/tokens';
import { useMedia, usePictureURL } from './useMedia';

export function BriefScreen({ id }: { id: string }) {
  const store = useData(); const nav = useNavigation(); const ui = useUI(); const actions = useBriefActions(); const media = useMedia();
  const brief = store.data.briefs.find(b => b.id === id);
  const [line, setLine] = useState(''); const [edit, setEdit] = useState<string>(); const [file, setFile] = useState(false); const [answer, setAnswer] = useState(false); const [doc, setDoc] = useState(false); const [ref, setRef] = useState(''); const [history, setHistory] = useState(false); const [pictureIndex, setPictureIndex] = useState(0); const [full, setFull] = useState(false);
  const pictures = store.data.attachments.filter(a => a.brief_id === id && a.mime_type.startsWith('image/')); const picture = pictures[pictureIndex]; const pictureURL = usePictureURL(picture?.storage_path);
  if (!brief) return <Page title="brief" back><Text muted>this brief is gone</Text></Page>;
  const project = store.data.projects.find(p => p.id === brief.project_id); const lines = store.data.brief_lines.filter(l => l.brief_id === id).sort((a, b) => a.created_at.localeCompare(b.created_at) || a.position - b.position); const questions = store.data.questions.filter(q => q.brief_id === id); const docs = store.data.brief_docs.filter(d => d.brief_id === id);
  const update = (patch: Record<string, unknown>) => { void store.mutate('briefs', 'update', { id, ...patch }); };
  const openRef = async (value: string) => { if (/^https?:\/\//i.test(value)) { await Linking.openURL(value); } else ui.toast({ text: value }); };
  const more = () => ui.menu(brief.text, [
    { label: 'edit thought', icon: 'edit', action: () => setEdit(brief.text) }, { label: 'copy with notes', icon: 'copy', action: () => { void actions.copy([brief]); } },
    { label: brief.archived ? 'bring back' : 'archive', icon: 'archive', action: () => update({ archived: !brief.archived }) },
    { label: 'add picture', icon: 'picture', action: () => { void media.attach(id); } }, { label: 'attach doc', icon: 'doc', action: () => setDoc(true) },
    { label: 'history', icon: 'clock', action: () => setHistory(true) }, { label: 'drop', icon: 'drop', destructive: true, action: () => { void actions.drop([brief]); } },
  ]);
  return <Page title={project?.name ?? 'to brief'} subtitle={`${brief.kind} · ${age(brief.created_at)}`} back action={<IconButton name="more" label="brief options" onPress={more} />}>
    <Text size={24} weight="semibold" style={{ lineHeight: 30 }}>{brief.text}</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}><Chip label={stateLabels[brief.state]} onPress={() => actions.setState([brief])} /><Chip label={brief.kind} kind={brief.kind} onPress={() => ui.menu('kind', kinds.map(kind => ({ label: kind, icon: kind, action: () => update({ kind }) })))} /><Chip label={brief.importance} onPress={() => ui.menu('importance', ['low','normal','high'].map(importance => ({ label: importance, action: () => update({ importance }) })))} /><Chip label={project?.name ?? 'to brief'} icon="projects" onPress={() => setFile(true)} /></View>
    <View style={{ flexDirection: 'row', gap: 8 }}><Button label="send to agent" icon="send" tone="live" onPress={() => nav.go({ screen: 'new-chat', briefIds: [id] })} style={{ flex: 1 }} /><IconButton name="picture" label="add picture" onPress={() => { void media.attach(id); }} /><IconButton name="doc" label="attach doc" onPress={() => setDoc(true)} /></View>
    {picture && <View style={{ gap: 8 }}><Pressable accessibilityRole="button" accessibilityLabel={`open picture ${pictureIndex + 1} of ${pictures.length}`} onPress={() => setFull(true)}>{pictureURL && <Image source={{ uri: pictureURL }} accessibilityLabel={picture.name} style={{ height: 150, width: '100%', borderRadius: 18 }} />}</Pressable>{pictures.length > 1 && <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}><IconButton name="back" label="previous picture" disabled={pictureIndex === 0} onPress={() => setPictureIndex(pictureIndex - 1)} /><Text mono size={11}>{pictureIndex + 1} / {pictures.length}</Text><IconButton name="right" label="next picture" disabled={pictureIndex === pictures.length - 1} onPress={() => setPictureIndex(pictureIndex + 1)} /></View>}</View>}
    {!!questions.length && <Text mono muted size={12}>questions</Text>}{questions.map(q => <View key={q.id} style={{ gap: 6, paddingVertical: 8 }}><Text color={!q.answered_at && !q.dismissed_at ? colors.amber : colors.secondary}>{q.question}</Text>{q.answered_at ? <Text mono muted size={12}>{q.answer_picks?.join(', ')}{q.answer_note ? ` — ${q.answer_note}` : ''} · {q.answered_via}</Text> : q.dismissed_at ? <Text mono muted size={12}>waved off</Text> : <Button label="choices" onPress={() => setAnswer(true)} />}</View>)}
    <Text mono muted size={12}>your lines</Text>{lines.map(l => <View key={l.id} style={{ flexDirection: 'row', gap: 8, alignItems: 'center', borderLeftWidth: l.source === 'agent' ? 2 : 0, borderLeftColor: colors.live, paddingLeft: l.source === 'agent' ? 12 : 0 }}><View style={{ flex: 1, gap: 5 }}><Text style={{ lineHeight: 22 }}>{l.text}</Text><Text mono muted size={11}>{l.source === 'agent' ? `${l.agent ?? 'agent'} · ` : ''}{age(l.created_at)}</Text></View>{l.source === 'user' && <IconButton name="more" label="line options" onPress={() => ui.menu(l.text, [{ label: 'copy', icon: 'copy', action: () => { void import('expo-clipboard').then(m => m.setStringAsync(l.text)); } }, { label: 'remove', icon: 'drop', destructive: true, action: () => { void ui.confirm({ title: 'remove this line?', body: l.text }).then(ok => { if (ok) ui.toast({ text: 'line removed', tone: 'undo', undo: () => {}, commit: () => { void store.mutate('brief_lines', 'delete', { id: l.id }); } }); }); } }])} />}</View>)}
    <Field accessibilityLabel="add a line" placeholder="add a line" multiline value={line} onChangeText={setLine} /><Button label="add line" disabled={!line.trim()} onPress={() => { void store.mutate('brief_lines', 'upsert', { id: Crypto.randomUUID(), brief_id: id, text: line.trim(), source: 'user', created_at: new Date().toISOString() }); setLine(''); }} />
    {!!docs.length && <Text mono muted size={12}>docs</Text>}{docs.map(d => <Pressable key={d.id} accessibilityRole="link" onPress={() => { void openRef(d.ref); }} onLongPress={() => ui.menu(d.label ?? d.ref, [{ label: 'open', icon: 'link', action: () => { void openRef(d.ref); } }, { label: 'remove reference', icon: 'drop', action: () => { void store.mutate('brief_docs', 'delete', { id: d.id }); } }])} style={{ padding: 16, borderRadius: 16, backgroundColor: colors.panel, gap: 5 }}><Text>{d.label ?? d.ref}</Text><Text mono muted size={12}>{d.ref}</Text></Pressable>)}
    {history && <><Text mono muted size={12}>history</Text>{store.data.brief_history.filter(h => h.brief_id === id).map(h => <Text key={String(h.id)} mono muted size={11}>{String(h.created_at)} · {String(h.action)}{h.before_value ? ` · ${JSON.stringify(h.before_value)}` : ''}</Text>)}</>}
    {file && <FileSheet ids={[id]} onClose={() => setFile(false)} />}{answer && <AnswerSheet questions={questions.filter(q => !q.answered_at && !q.dismissed_at)} onClose={() => setAnswer(false)} />}
    {edit !== undefined && <Sheet title="edit thought" onClose={() => setEdit(undefined)}><Field accessibilityLabel="thought" value={edit} onChangeText={setEdit} multiline /><Button label="save" tone="live" disabled={!edit.trim()} onPress={() => { update({ text: edit.trim() }); setEdit(undefined); }} /></Sheet>}
    {doc && <Sheet title="attach doc" onClose={() => setDoc(false)}><Field accessibilityLabel="link or path" placeholder="link or path" value={ref} onChangeText={setRef} autoCapitalize="none" /><Button label="attach" tone="live" disabled={!ref.trim()} onPress={() => { const existing = docs.some(d => d.ref === ref.trim()); if (!existing) void store.mutate('brief_docs', 'upsert', { id: Crypto.randomUUID(), brief_id: id, ref: ref.trim(), label: null }); setDoc(false); setRef(''); }} /></Sheet>}
    {full && <Modal visible onRequestClose={() => setFull(false)}><View style={{ flex: 1, backgroundColor: colors.ground, paddingTop: 40 }}><IconButton name="close" label="close picture" onPress={() => setFull(false)} />{pictureURL && <Image source={{ uri: pictureURL }} accessibilityLabel={picture?.name} resizeMode="contain" style={{ flex: 1 }} />}</View></Modal>}
  </Page>;
}
