import { projectDropConfirmation } from '../../ui/confirmationCopy';
import { useState } from 'react';
import { View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { projectAgentPrompt } from '../../../../packages/core/src/agentPrompt';
import * as Crypto from 'expo-crypto';
import { useData, type Change } from '../data/DataProvider';
import { useDraft } from '../data/useDraft';
import { useNavigation } from '../navigation/Navigation';
import { Page } from '../../ui/Page';
import { Text } from '../../ui/Text';
import { Button } from '../../ui/Button';
import { useUI } from '../../ui/UIProvider';
import { type Brief } from '../../lib/model';
import { parseDump } from '../../lib/dump';
import { ProjectEditor, type ProjectEditMode } from './ProjectEditor';
import { captureChanges } from '../capture/captureChanges';
import { ProjectLiveLine } from './ProjectLiveLine';
import { ProjectHeader } from './ProjectHeader';
import { ProjectCapture } from './ProjectCapture';
import { ProjectOverview } from './ProjectOverview';
import { ProjectControls } from './ProjectControls';
import { ProjectBriefList } from './ProjectBriefList';
import { ProjectFigures } from './ProjectFigures';
import { useProjectSelection } from './useProjectSelection';
import { emptyProjectFilters, filterProjectBriefs, projectBriefChat, projectOpeningView } from './projectView';
import { CaptureAttempt } from '../capture/captureAttempt';
import { captureDefaults, completeCapture, type CaptureDraft } from '../capture/captureDraft';
import { useExport } from '../briefs/useExport';

export function ProjectScreen({ id }: { id: string }) {
  return <ProjectView key={id} id={id} />;
}
function ProjectView({ id }: { id: string }) {
  const exportFiles = useExport();
  const store = useData(); const nav = useNavigation(); const ui = useUI();
  const project = store.data.projects.find(p => p.id === id); const settings = store.data.user_settings[0];
  const [savedView, setView] = useDraft(`project-view:${id}`, projectOpeningView(settings?.preferences.projectView, project?.view));
  const view = projectOpeningView(savedView, project?.view);
  const defaultKind = settings?.default_kind ?? 'idea';
  const [stored, setDraft, draftReady] = useDraft<CaptureDraft>(`project-capture:${id}`, { text: '', projectIds: [id], kind: defaultKind, explicitKind: false, picture: null });
  const draft = captureDefaults(stored, defaultKind); const captureKind = draft.kind;
  const [attempt] = useState(() => new CaptureAttempt<Change[]>());
  const [busy, setBusy] = useState(false); const [edit, setEdit] = useState<ProjectEditMode>(); const [figures, setFigures] = useState(false);
  const [filters, setFilters] = useState(emptyProjectFilters); const [jump, setJump] = useState(0);
  const [listY, setListY] = useState(0); const [onItY, setOnItY] = useState(0);
  const [scrollTarget, setScrollTarget] = useState<{ y: number; key: number }>();
  const allBriefs = store.data.briefs.filter(brief => brief.project_id === id);
  const selection = useProjectSelection(allBriefs);
  if (!project) return <Page title="project" back><Text muted>this project is gone</Text></Page>;
  const chats = store.data.chats.filter(c => c.project_id === id);
  const running = chats.filter(c => c.state === 'running');
  const pc = store.data.pcs.find(p => p.id === (running[0]?.pc_id ?? settings?.selected_pc_id)) ?? store.data.pcs[0];
  const chatFor = (brief: Brief) => projectBriefChat(brief, chats, [...store.data.chat_briefs, ...store.data.chat_messages.flatMap(m => Array.isArray(m.payload.brief_ids) ? m.payload.brief_ids.map(brief_id => ({ chat_id: m.chat_id, brief_id })) : [])]);
  const briefs = filterProjectBriefs(allBriefs, filters, chatFor);
  const drop = async () => {
    if (!draftReady || (!draft.text.trim() && !draft.picture) || attempt.pending) return false;
    setBusy(true);
    try {
      const changes = await attempt.run(JSON.stringify({ id, draft }), () => captureChanges(parseDump(draft.text || 'picture', false), { ...draft, projectIds: [id] }, store.userId, Crypto.randomUUID, new Date().toISOString()).map(change => change.table === 'briefs' ? { ...change, row: { ...change.row, position: Math.min(0, ...allBriefs.map(brief => brief.position)) - 1 } } : change), changes => store.defer(changes, `filed to ${project.name}`, true));
      if (!changes) return false;
      setDraft(current => completeCapture(current, draft, { defaultKind, keepProject: true, projectId: id }));
      return true;
    } catch (error) { ui.toast({ text: String(error), tone: 'error' }); throw error; }
    finally { setBusy(false); }
  };
  const copy = () => { void Clipboard.setStringAsync(projectAgentPrompt(project)).then(() => ui.toast({ text: 'prompt copied · paste it into an agent with Brief MCP', tone: 'done' })).catch(error => ui.toast({ text: String(error), tone: 'error' })); };
  const more = () => ui.menu(project.name, [
    { label: 'export…', icon: 'doc', action: () => exportFiles({ type: 'project', id }) },
    { label: 'copy a prompt', icon: 'copy', action: copy },
    { label: 'figures', icon: 'list', action: () => setFigures(true) },
    { label: 'rename', icon: 'edit', action: () => setEdit('rename') },
    { label: 'icon or picture', icon: 'picture', action: () => setEdit('appearance') },
    { label: 'repo & path', icon: 'code', detail: project.repo_path ?? undefined, action: () => setEdit('repo') },
    { label: project.pinned ? 'unpin' : 'pin', icon: 'pin', action: () => { void store.mutate('projects', 'update', { id, pinned: !project.pinned }); } },
    { label: 'move to a shelf', icon: 'right', action: () => ui.menu('move to a shelf', store.data.shelves.map(shelf => ({ label: shelf.name, detail: shelf.id === project.shelf_id ? 'here now' : undefined, action: () => { void store.mutate('projects', 'update', { id, shelf_id: shelf.id, folder_id: shelf.id === project.shelf_id ? project.folder_id : null }); } }))) },
    { label: 'drop project', icon: 'drop', destructive: true, action: () => { void ui.confirm(projectDropConfirmation(project.name, allBriefs.length)).then(ok => { if (ok) void store.defer([{ table: 'projects', verb: 'delete', row: { id } }], 'project dropped').then(nav.back); }); } },
  ], { subtitle: `${store.data.shelves.find(s => s.id === project.shelf_id)?.name ?? ''} · ${allBriefs.length} briefs`, icon: 'projects' });
  const header = (compact = false) => <ProjectHeader project={project} copy={copy} more={more} edit={() => setEdit('repo')} search={() => nav.go({ screen: 'search', projectId: id })} compact={compact} running={!!running.length} />;
  return <Page title={project.name} collapsible footer={selection.footer} customHeader={header()} compactHeader={header(true)} gap={12} scrollTarget={scrollTarget}>
    <ProjectOverview project={project} editOverview={() => setEdit('overview')} />
    <ProjectLiveLine chats={running} pc={pc} jump={() => { setJump(value => value + 1); setView('state'); void store.mutate('projects', 'update', { id, folded_sections: project.folded_sections.filter(section => section !== 'on it') }); setScrollTarget({ y: Math.max(0, listY + onItY - 48), key: jump + 1 }); }} />
    <ProjectCapture name={project.name} text={draft.text} setText={text => setDraft({ ...draft, text })} picture={draft.picture} setPicture={picture => setDraft(current => ({ ...current, picture }))} kind={captureKind} setKind={kind => setDraft({ ...draft, kind, explicitKind: true })} kindOrder={settings?.kind_order} busy={busy || !draftReady} drop={drop} />
    <ProjectControls view={view} setView={setView} filters={filters} setFilters={setFilters} count={briefs.length} />
      {!briefs.length ? <View style={{ paddingVertical: 55, paddingHorizontal: 8, gap: 8, alignItems: 'center' }}><Text size={18} weight="medium">{allBriefs.length ? 'nothing matches' : `nothing in ${project.name} yet`}</Text><Text mono muted size={13} style={{ textAlign: 'center' }}>{allBriefs.length ? 'loosen a filter or clear it to see the rest' : 'drop the first one in the line above'}</Text>{!!allBriefs.length && <Button label="clear filter" onPress={() => setFilters(emptyProjectFilters)} style={{ alignSelf: 'flex-start', marginTop: 7 }} />}</View> : <View onLayout={event => setListY(event.nativeEvent.layout.y)}><ProjectBriefList held={selection.held} toggleHeld={selection.toggle} onItLayout={setOnItY} briefs={briefs} project={{ ...project, view }} chatFor={chatFor} onFold={folded_sections => { void store.mutate('projects', 'update', { id, folded_sections }); }} /></View>}
    {edit && <ProjectEditor project={project} mode={edit} onClose={() => setEdit(undefined)} />}
    {selection.dialogs}
    {figures && <ProjectFigures name={project.name} briefs={allBriefs} chats={chats} chatFor={chatFor} close={() => setFigures(false)} />}
  </Page>;
}
