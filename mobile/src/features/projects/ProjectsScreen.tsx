import { projectDropConfirmation } from '../../ui/confirmationCopy';
import { useState } from 'react';
import * as Clipboard from 'expo-clipboard';
import { projectAgentPrompt } from '../../../../packages/core/src/agentPrompt';
import { View, useWindowDimensions, Platform, PanResponder } from 'react-native';
import { useDraft } from '../data/useDraft';
import { useData } from '../data/DataProvider';
import { useNavigation } from '../navigation/Navigation';
import { Page } from '../../ui/Page';
import { Text } from '../../ui/Text';
import { useTextScale } from '../../ui/DisplayPreferences';
import { Icon } from '../../ui/Icon';
import { IconButton } from '../../ui/IconButton';
import { useUI } from '../../ui/UIProvider';
import { colors } from '../../design/tokens';
import { ProjectEditor, type ProjectEditMode } from './ProjectEditor';
import { ProjectTile } from './ProjectTile';
import { ShelfPicker } from './ShelfPicker';
import { useFolderActions } from './useFolderActions';
import { FolderTile } from './FolderTile';
import { ShelfGrid } from './ShelfGrid';
import { Sheet } from '../../ui/Sheet';
import { Field } from '../../ui/Field';
import { Button } from '../../ui/Button';
import type { Project } from '../../lib/model';

export function ProjectsScreen({ create, onCreateDone }: { create: boolean; onCreateDone: () => void }) {
  const store = useData(); const nav = useNavigation(); const ui = useUI(); const dimensions = useWindowDimensions();
  const [saved, setSaved] = useDraft('shelf-view', { shelfId: '', openFolders: [] as string[] });
  const shelfId = saved.shelfId; const openFolders = saved.openFolders;
  const setShelfId = (id: string) => setSaved(old => ({ ...old, shelfId: id }));
  const setOpenFolders = (update: (old: string[]) => string[]) => setSaved(old => ({ ...old, openFolders: update(old.openFolders) }));
  const folderActions = useFolderActions(id => setOpenFolders(old => [...new Set([...old, id])]));
  const [picker, setPicker] = useState(false); const [edit, setEdit] = useState<{ project: Project; mode: ProjectEditMode }>(); const [freshId, setFreshId] = useState<string>();
  const shelf = store.data.shelves.find(s => s.id === shelfId) ?? store.data.shelves[0];
  const projects = store.data.projects.filter(p => p.shelf_id === shelf?.id).sort((a, b) => Number(b.pinned) - Number(a.pinned) || a.position - b.position);
  const folders = store.data.folders.filter(f => f.shelf_id === shelf?.id).sort((a, b) => Number(b.pinned) - Number(a.pinned) || a.position - b.position);
  const count = store.data.briefs.filter(b => !b.archived && projects.some(p => p.id === b.project_id)).length;
  const textScale = useTextScale();
  const columns = textScale > 1 || dimensions.fontScale > 1.25 ? 2 : 3;
  const width = ((Platform.OS === 'web' ? Math.min(dimensions.width, 430) : dimensions.width) - 40 - 12 * (columns - 1)) / columns;
  const menu = (p: Project) => ui.menu(p.name, [
    { label: 'open', icon: 'projects', action: () => nav.go({ screen: 'project', id: p.id }) },
    { label: 'copy a prompt', icon: 'copy', action: () => { void Clipboard.setStringAsync(projectAgentPrompt(p)).then(() => ui.toast({ text: 'prompt copied · paste it into an agent with Brief MCP', tone: 'done' })).catch(error => ui.toast({ text: String(error), tone: 'error' })); } },
    { label: p.pinned ? 'unpin' : 'pin', icon: 'pin', action: () => { void store.mutate('projects', 'update', { id: p.id, pinned: !p.pinned }); } },
    { label: 'rename', icon: 'edit', action: () => setEdit({ project: p, mode: 'rename' }) },
    { label: 'icon or picture', icon: 'picture', action: () => setEdit({ project: p, mode: 'appearance' }) },
    { label: 'move to a shelf', icon: 'right', detail: shelf?.name, action: () => ui.menu('move to a shelf', store.data.shelves.map(s => ({ label: s.name, detail: s.id === p.shelf_id ? 'here now' : undefined, action: () => { void store.mutate('projects', 'update', { id: p.id, shelf_id: s.id, folder_id: s.id === p.shelf_id ? p.folder_id : null }); } }))) },
    { label: 'repo & path', icon: 'code', detail: p.repo_path ?? undefined, action: () => setEdit({ project: p, mode: 'repo' }) },
    { label: 'drop project', icon: 'drop', destructive: true, action: () => { void ui.confirm(projectDropConfirmation(p.name, store.data.briefs.filter(brief => brief.project_id === p.id).length)).then(ok => { if (ok) void store.defer([{ table: 'projects', verb: 'delete', row: { id: p.id } }], 'project dropped'); }); } },
  ]);
  const glitchCount = (p: Project) => store.data.briefs.filter(b => b.project_id === p.id && b.kind === 'glitch' && !b.archived && !['done', 'parked'].includes(b.state)).length;
  const tile = (project: Project) => <ProjectTile key={project.id} project={project} width={width} count={store.data.briefs.filter(brief => brief.project_id === project.id && !brief.archived).length} glitches={glitchCount(project)} hidden={!!project.folder_id && !openFolders.includes(project.folder_id)} fresh={freshId === project.id} open={() => nav.go({ screen: 'project', id: project.id })} menu={() => menu(project)} />;
  return <Page title={shelf?.name ?? 'projects'} count={count} onTitlePress={() => setPicker(true)} action={<><IconButton name="down" label="choose shelf" onPress={() => setPicker(true)} /><IconButton name="search" label="search everywhere" onPress={() => nav.go({ screen: 'search' })} /></>}>
    <View {...PanResponder.create({ onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 20 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5, onPanResponderRelease: (_, g) => { if (Math.abs(g.dx) < 40 || store.data.shelves.length < 2) return; const shelves = [...store.data.shelves].sort((a,b) => a.position-b.position); const next = (shelves.findIndex(s => s.id === shelf?.id) + (g.dx < 0 ? 1 : -1) + shelves.length) % shelves.length; setShelfId(shelves[next]!.id); } }).panHandlers} style={{ width: '100%' }}>
      <ShelfGrid key={shelf?.id} width={width} columns={columns} open={openFolders} entries={[
        ...folders.flatMap(f => [
          { id: f.id, folder: true, node: <FolderTile folder={f} projects={projects.filter(p => p.folder_id === f.id)} width={width} open={openFolders.includes(f.id)} toggle={() => setOpenFolders(old => old.includes(f.id) ? old.filter(id => id !== f.id) : [...old, f.id])} menu={() => folderActions.menu(f)} /> },
          ...projects.filter(p => p.folder_id === f.id).map((p, order) => ({ id: p.id, folderId: f.id, order, node: tile(p) })),
        ]),
        ...projects.filter(p => !p.folder_id).map(p => ({ id: p.id, node: tile(p) })),
      ]} />
    </View>
    {!projects.length && !folders.length && <View style={{ paddingVertical: 120, alignItems: 'center', gap: 10 }}><Icon name="projects" size={34} color={colors.quiet} /><Text size={18} color={colors.secondary}>nothing on {shelf?.name ?? 'this shelf'} yet</Text><Text mono muted size={13}>the action below makes the first project</Text></View>}
    {(create || edit) && <ProjectEditor project={edit?.project} mode={edit?.mode} onCreated={setFreshId} shelfId={shelf?.id} onClose={() => { setEdit(undefined); onCreateDone(); }} />}
    {picker && <ShelfPicker selected={shelf?.id} onSelect={setShelfId} onClose={() => setPicker(false)} />}
    {folderActions.renaming && <Sheet title="rename folder" onClose={folderActions.close}><Field accessibilityLabel="folder name" value={folderActions.name} onChangeText={folderActions.setName} autoFocus /><Button label="save" tone="live" disabled={!folderActions.name.trim()} onPress={() => { void folderActions.rename(); }} /></Sheet>}
  </Page>;
}
