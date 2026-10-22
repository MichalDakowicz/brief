import { useState } from 'react';
import { View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { useData } from '../data/DataProvider';
import { useDraft } from '../data/useDraft';
import { useNavigation } from '../navigation/Navigation';
import { Page } from '../../ui/Page';
import { Text } from '../../ui/Text';
import { Chip } from '../../ui/Chip';
import { IconButton } from '../../ui/IconButton';
import { Field } from '../../ui/Field';
import { useUI } from '../../ui/UIProvider';
import { BriefList } from '../briefs/BriefList';
import { ProjectEditor } from './ProjectEditor';
import { kinds, type Kind } from '../../lib/model';
import { ProjectIcon } from '../../ui/ProjectIcon';
import { CaptureInput } from '../capture/CaptureInput';
import { Button } from '../../ui/Button';
import { parseDump } from '../../lib/dump';
import { ProjectLiveLine } from './ProjectLiveLine';
import * as Crypto from 'expo-crypto';

export function ProjectScreen({ id }: { id: string }) {
  const store = useData(); const nav = useNavigation(); const ui = useUI(); const project = store.data.projects.find(p => p.id === id);
  const [expanded, setExpanded] = useState(false); const [captureKind, setCaptureKind] = useState<Kind>(store.data.user_settings[0]?.default_kind ?? 'idea');
  const [kind, setKind] = useState<Kind>(); const [draft, setDraft] = useDraft(`project-capture:${id}`, { text: '' }); const text = draft.text; const setText = (text: string) => setDraft({ text }); const [busy, setBusy] = useState(false); const [edit, setEdit] = useState(false); const [filter, setFilter] = useState(false);
  if (!project) return <Page title="project" back><Text muted>this project is gone</Text></Page>;
  const briefs = store.data.briefs.filter(b => b.project_id === id && (!kind || b.kind === kind));
  const running = store.data.chats.filter(c => c.project_id === id && c.state === 'running');
  const drop = async () => {
    if (!text.trim() || busy) return;
    setBusy(true);
    try {
      const now = new Date().toISOString();
      const parsed = parseDump(text, false); const briefId = Crypto.randomUUID();
      await store.transact([{ table: 'briefs', verb: 'upsert', row: { id: briefId, text: parsed[0]!.text, kind: captureKind, state: 'open', project_id: id, importance: 'normal', archived: false, position: 0, agent: null, created_at: now, updated_at: now } }, ...parsed[0]!.notes.map((text, position) => ({ table: 'brief_lines' as const, verb: 'upsert' as const, row: { id: Crypto.randomUUID(), brief_id: briefId, text, source: 'user', position, created_at: now } }))]);
      setExpanded(false);
      setDraft(current => current.text === text ? { text: '' } : current);
    } catch (error) { ui.toast({ text: String(error), tone: 'error' }); }
    finally { setBusy(false); }
  };
  const more = () => ui.menu(project.name, [
    { label: 'edit project', icon: 'edit', action: () => setEdit(true) }, { label: 'copy a prompt', icon: 'copy', action: () => { void Clipboard.setStringAsync([project.name, project.repo_url, project.repo_path, ...briefs.filter(b => b.state === 'open' && !b.archived).map(b => b.text)].filter(Boolean).join('\n')); ui.toast({ text: 'copied' }); } },
    { label: 'figures', icon: 'list', action: () => ui.menu('figures', kinds.map(k => ({ label: k, detail: String(briefs.filter(b => b.kind === k && !b.archived).length), action: () => setKind(k) }))) },
    { label: 'drop project', icon: 'drop', destructive: true, action: () => { void ui.confirm({ title: `drop ${project.name}?`, body: 'its briefs stay; they just become unfiled.' }).then(ok => { if (ok) { void store.defer([{ table: 'projects', verb: 'delete', row: { id } }], 'project dropped').then(nav.back); } }); } },
  ]);
  return <Page collapsible art={<View style={{ width: 50, height: 50, borderRadius: 16, backgroundColor: project.color, alignItems: 'center', justifyContent: 'center' }}><ProjectIcon name={project.icon} /></View>} title={project.name} subtitle={[project.repo_url, project.repo_path].filter(Boolean).join(' · ')} back action={<><IconButton name="search" label={`search in ${project.name}`} onPress={() => nav.go({ screen: 'search', projectId: id })} /><IconButton name="more" label="project options" onPress={more} /></>}>
    <ProjectLiveLine chats={running} open={chat => nav.go({ screen: 'chat', id: chat.id })} />
    {expanded ? <View style={{ gap: 10 }}><CaptureInput value={text} onChange={setText} raw={false} editable={!busy} /><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>{(store.data.user_settings[0]?.kind_order ?? [...kinds]).map(k => <Chip key={k} label={k} kind={k} selected={captureKind === k} onPress={() => setCaptureKind(k)} />)}</View><Button label="drop" icon="dump" tone="live" busy={busy} disabled={!text.trim()} onPress={() => { void drop(); }} style={{ alignSelf: 'flex-end', minHeight: 44, paddingVertical: 8 }} /></View> : <Field accessibilityLabel="dump into this project" placeholder="what just hit you?" value={text} onChangeText={setText} onFocus={() => setExpanded(true)} style={{ minHeight: 50 }} />}

    <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}><Chip label={project.view} icon="list" onPress={() => ui.menu('view', (['state','kind','days'] as const).map(view => ({ label: view, action: () => { void store.mutate('projects', 'update', { id, view }); } })))} />{kind && <Chip label={`${kind} ×`} selected onPress={() => setKind(undefined)} />}<IconButton name="filter" label="filter briefs" onPress={() => setFilter(!filter)} /></View>
    {filter && <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>{kinds.map(k => <Chip key={k} label={k} kind={k} selected={k === kind} onPress={() => setKind(k === kind ? undefined : k)} />)}</View>}
    {!briefs.length && <View style={{ paddingVertical: 80, alignItems: 'center', gap: 10 }}><Text muted>nothing here yet</Text><Text mono muted size={13}>dump a thought above</Text></View>}<BriefList briefs={briefs} view={project.view} foldedSections={project.folded_sections} onFold={folded_sections => { void store.mutate('projects', 'update', { id, folded_sections }); }} />{edit && <ProjectEditor project={project} onClose={() => setEdit(false)} />}
  </Page>;
}
