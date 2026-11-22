import { useRef, useState } from 'react';
import { briefPictures, newBriefLine, orderedBriefLines, waitingBriefQuestions } from '@brief/core/briefPresentation';
import { BriefStateBadge } from '@brief/ui';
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
import { kinds, age } from '../../lib/model';
import { colors } from '../../design/tokens';
import { MarkdownText } from '../../ui/MarkdownText';
import { BriefStatus } from './BriefStatus';
import { BriefCover } from './BriefCover';
import { BriefRow } from './BriefRow';
import { BriefUserLine } from './BriefUserLine';
import { BriefAnswerChip } from './BriefAnswerChip';
import { LinePicture } from './LinePicture';
import { useMedia, usePictureURL } from './useMedia';

export function BriefScreen({ id, openAnswer = false }: { id: string; openAnswer?: boolean }) {
  const store = useData(); const nav = useNavigation(); const ui = useUI(); const actions = useBriefActions(); const media = useMedia();
  const brief = store.data.briefs.find(b => b.id === id);
  const [line, setLine] = useState(''); const [writing, setWriting] = useState(false); const [edit, setEdit] = useState<string>(); const [file, setFile] = useState(false); const [answer, setAnswer] = useState(openAnswer); const [answerRoute, setAnswerRoute] = useState(nav.route); const [doc, setDoc] = useState(false); const [ref, setRef] = useState(''); const [history, setHistory] = useState(false); const [pictureIndex, setPictureIndex] = useState(0); const [viewerId, setViewerId] = useState<string>();
  const writeLock = useRef(false);
  if (answerRoute !== nav.route) { setAnswerRoute(nav.route); if (openAnswer) setAnswer(true); }
  const lines = orderedBriefLines(store.data.brief_lines, id);
  const { cover, byLine } = briefPictures(store.data.attachments, lines, id);
  const picture = viewerId ? byLine.get(viewerId) ?? cover.find(item => item.id === viewerId) : undefined;
  const pictureURL = usePictureURL(picture?.storage_path);
  if (!brief) return <Page title="brief" back><Text muted>this brief is gone</Text></Page>;
  const project = store.data.projects.find(p => p.id === brief.project_id); const questions = store.data.questions.filter(q => q.brief_id === id); const docs = store.data.brief_docs.filter(d => d.brief_id === id);
  const waiting = waitingBriefQuestions(questions, id);
  const update = (patch: Record<string, unknown>) => { void store.mutate('briefs', 'update', { id, ...patch }); };
  const openLink = (url: string) => { void Linking.openURL(url).catch(() => ui.toast({ text: 'could not open link', tone: 'error' })); };
  const openRef = (value: string) => { if (/^https?:\/\//i.test(value)) openLink(value); else ui.toast({ text: value }); };
  const write = async (withPicture = false) => {
    if (writeLock.current || (!withPicture && !line.trim())) return;
    writeLock.current = true; setWriting(true);
    const draft = line;
    try {
      if (withPicture) {
        if (!await media.attach(id, draft)) return;
      } else {
        await store.mutate('brief_lines', 'upsert', newBriefLine(lines, id, draft, Crypto.randomUUID(), new Date().toISOString()));
      }
      setLine(current => current === draft ? '' : current);
    } catch (error) { ui.toast({ text: String(error), tone: 'error' }); }
    finally { writeLock.current = false; setWriting(false); }
  };
  const more = () => ui.menu(brief.text, [
    { label: 'export…', icon: 'doc', action: () => actions.exportBriefs([brief]) },
    { label: 'copy a prompt', icon: 'copy', action: () => { void actions.copyPrompt([brief]); } },
    { label: 'edit thought', icon: 'edit', action: () => setEdit(brief.text) }, { label: 'copy with notes', icon: 'copy', action: () => { void actions.copy([brief]); } },
    { label: brief.archived ? 'bring back' : 'archive', icon: 'archive', action: () => { void store.defer([{ table: 'briefs', verb: 'update', row: { id, archived: !brief.archived } }], brief.archived ? 'brought back' : 'archived'); } },
    { label: 'add picture', icon: 'picture', action: () => { void media.attach(id); } }, { label: 'attach doc', icon: 'doc', action: () => setDoc(true) },
    { label: 'history', icon: 'clock', action: () => setHistory(true) }, { label: 'drop', icon: 'drop', destructive: true, action: () => { void actions.drop([brief]); } },
  ]);
  return <Page title={project?.name ?? 'to brief'} subtitle={`${brief.kind} · ${age(brief.created_at)}`} back action={<IconButton name="more" label="brief options" onPress={more} />}>
    <MarkdownText onLinkPress={openLink} size={24} weight="semibold" style={{ lineHeight: 30 }}>{brief.text}</MarkdownText><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}><BriefStateBadge state={brief.archived ? 'archive' : waiting.length ? 'blocked' : brief.state} onPress={() => actions.setState([brief])} render={props => <Chip {...props} icon="down" color={!brief.archived && (brief.state === 'blocked' || waiting.length) ? colors.amber : undefined} />} /><Chip label={brief.kind} kind={brief.kind} onPress={() => ui.menu('kind', kinds.map(kind => ({ label: kind, icon: kind, action: () => update({ kind }) })))} /><Chip label={brief.importance} onPress={() => ui.menu('importance', ['low','normal','high'].map(importance => ({ label: importance, action: () => update({ importance }) })))} /><Chip label={project?.name ?? 'to brief'} icon="projects" onPress={() => setFile(true)} /></View>
    {brief.state !== 'open' || brief.archived ? <BriefStatus brief={brief} answer={() => setAnswer(true)} /> : <View style={{ flexDirection: 'row', gap: 8 }}><Button label="send to agent" icon="send" tone="live" onPress={() => nav.go({ screen: 'new-chat', briefIds: [id] })} style={{ flex: 1 }} /><IconButton name="copy" label="copy a prompt" onPress={() => { void actions.copyPrompt([brief]); }} /><IconButton name="picture" label="add picture" onPress={() => { void media.attach(id); }} /><IconButton name="doc" label="attach doc" onPress={() => setDoc(true)} /></View>}
    <BriefCover pictures={cover} selected={Math.min(pictureIndex, Math.max(0, cover.length - 1))} onSelect={setPictureIndex} open={setViewerId} />

    {!!questions.length && <Text mono muted size={12}>questions</Text>}{questions.map(q => <View key={q.id} style={{ gap: 6, paddingVertical: 8 }}><Text color={!q.answered_at && !q.dismissed_at ? colors.amber : colors.secondary}>{q.question}</Text>{q.answered_at ? <Text mono muted size={12}>{q.answer_picks?.join(', ')}{q.answer_note ? ` — ${q.answer_note}` : ''} · {q.answered_via}</Text> : q.dismissed_at ? <Text mono muted size={12}>waved off</Text> : <BriefAnswerChip optionCount={q.options.length} onPress={() => setAnswer(true)} />}</View>)}
    <Text accessibilityRole="header" mono muted size={12}>your lines · {lines.filter(item => item.source === 'user').length}</Text>
    {lines.filter(item => item.source === 'user').map(item => <BriefUserLine key={item.id} line={item} picture={byLine.get(item.id)} openLink={openLink} openPicture={setViewerId} />)}
    <Field accessibilityLabel="add a line" placeholder="add a line" multiline value={line} onChangeText={setLine} editable={!writing} />
    <View style={{ flexDirection: 'row', gap: 8 }}>
      <IconButton name="picture" label="add a picture note" disabled={writing} onPress={() => { void write(true); }} />
      <Button label="add line" busy={writing} disabled={!line.trim()} onPress={() => { void write(); }} style={{ flex: 1 }} />
    </View>
    {!!lines.filter(l => l.source === 'agent').length && <><Text mono muted size={12}>debrief</Text><View accessibilityLabel="agent debrief" style={{ borderLeftWidth: 2, borderLeftColor: '#A3E6358C', paddingLeft: 12, gap: 12 }}>{lines.filter(l => l.source === 'agent').map(l => <View key={l.id} style={{ gap: 5 }}><Text mono muted size={11}>{l.agent ?? 'agent'} · {age(l.created_at)}</Text>{byLine.has(l.id) && <LinePicture picture={byLine.get(l.id)!} open={() => setViewerId(l.id)} />}<MarkdownText onLinkPress={openLink} size={15} style={{ lineHeight: 22 }}>{l.text}</MarkdownText></View>)}</View></>}

    {!!docs.length && <Text mono muted size={12}>docs</Text>}{docs.map(d => <Pressable key={d.id} accessibilityRole="link" onPress={() => openRef(d.ref)} onLongPress={() => ui.menu(d.label ?? d.ref, [{ label: 'open', icon: 'link', action: () => openRef(d.ref) }, { label: 'remove reference', icon: 'drop', action: () => { void store.mutate('brief_docs', 'delete', { id: d.id }); } }])} style={{ padding: 16, borderRadius: 16, backgroundColor: colors.panel, gap: 5 }}><Text>{d.label ?? d.ref}</Text><Text mono muted size={12}>{d.ref}</Text></Pressable>)}
    {history && <><Text mono muted size={12}>history</Text><View style={{ borderLeftWidth: 1.5, borderColor: colors.edge, marginLeft: 3, paddingLeft: 16, gap: 16 }}>{store.data.brief_history.filter(h => h.brief_id === id).map(h => <View key={String(h.id)} style={{ gap: 5 }}><View style={{ position: 'absolute', left: -20, top: 4, width: 6, height: 6, borderRadius: 3, backgroundColor: colors.quiet }} /><Text mono muted size={11}>{age(String(h.created_at))} · {String(h.action)}</Text>{!!h.before_value && typeof h.before_value === 'object' && typeof (h.before_value as Record<string, unknown>).text === 'string' && <Text size={14} color={colors.secondary}>{String((h.before_value as Record<string, unknown>).text)}</Text>}</View>)}</View></>}
    {!!project && <><Text mono muted size={12}>more in {project.name}</Text>{store.data.briefs.filter(item => item.project_id === project.id && item.id !== id && !item.archived).slice(0, 3).map(item => <BriefRow key={item.id} brief={item} onMenu={() => actions.menu(item)} />)}</>}

    {file && <FileSheet ids={[id]} onClose={() => setFile(false)} />}{answer && <AnswerSheet questions={questions.filter(q => !q.answered_at && !q.dismissed_at)} onClose={() => setAnswer(false)} />}
    {edit !== undefined && <Sheet title="edit thought" onClose={() => setEdit(undefined)}><Field accessibilityLabel="thought" value={edit} onChangeText={setEdit} multiline /><Button label="save" tone="live" disabled={!edit.trim()} onPress={() => { update({ text: edit.trim() }); setEdit(undefined); }} /></Sheet>}
    {doc && <Sheet title="attach doc" onClose={() => setDoc(false)}><Field accessibilityLabel="link or path" placeholder="link or path" value={ref} onChangeText={setRef} autoCapitalize="none" /><Button label="attach" tone="live" disabled={!ref.trim()} onPress={() => { const existing = docs.some(d => d.ref === ref.trim()); if (!existing) void store.mutate('brief_docs', 'upsert', { id: Crypto.randomUUID(), brief_id: id, ref: ref.trim(), label: null }); setDoc(false); setRef(''); }} /></Sheet>}
    {picture && <Modal visible onRequestClose={() => setViewerId(undefined)}><View style={{ flex: 1, backgroundColor: colors.ground, paddingTop: 40 }}><IconButton name="close" label="close picture" onPress={() => setViewerId(undefined)} />{pictureURL && <Image source={{ uri: pictureURL }} accessibilityLabel={picture?.name} resizeMode="contain" style={{ flex: 1 }} />}</View></Modal>}
  </Page>;
}
