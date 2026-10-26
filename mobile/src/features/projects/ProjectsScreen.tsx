import { useState } from 'react';
import * as Clipboard from 'expo-clipboard';
import { projectAgentPrompt } from '../../../../packages/core/src/agentPrompt';
import { Pressable, View, useWindowDimensions, Platform, PanResponder } from 'react-native';
import { useDraft } from '../data/useDraft';
import { useData } from '../data/DataProvider';
import { useNavigation } from '../navigation/Navigation';
import { Page } from '../../ui/Page';
import { Text } from '../../ui/Text';
import { Icon } from '../../ui/Icon';
import { IconButton } from '../../ui/IconButton';
import { useUI } from '../../ui/UIProvider';
import { colors } from '../../design/tokens';
import { ProjectEditor } from './ProjectEditor';
import { ShelfPicker } from './ShelfPicker';
import { useFolderActions } from './useFolderActions';
import { FolderTile } from './FolderTile';
import { FolderLoop } from './FolderLoop';
import { ProjectIcon } from '../../ui/ProjectIcon';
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
  const [cells, setCells] = useState<Record<string, { x: number; y: number; width: number; height: number }>>({}); const [gridHeight, setGridHeight] = useState(0);
  const [picker, setPicker] = useState(false); const [edit, setEdit] = useState<Project>();
  const shelf = store.data.shelves.find(s => s.id === shelfId) ?? store.data.shelves[0];
  const projects = store.data.projects.filter(p => p.shelf_id === shelf?.id).sort((a, b) => Number(b.pinned) - Number(a.pinned) || a.position - b.position);
  const folders = store.data.folders.filter(f => f.shelf_id === shelf?.id).sort((a, b) => Number(b.pinned) - Number(a.pinned) || a.position - b.position);
  const count = store.data.briefs.filter(b => !b.archived && projects.some(p => p.id === b.project_id)).length;
  const columns = dimensions.fontScale > 1.25 ? 2 : 3;
  const width = ((Platform.OS === 'web' ? Math.min(dimensions.width, 430) : dimensions.width) - 40 - 12 * (columns - 1)) / columns;
  const menu = (p: Project) => ui.menu(p.name, [
    { label: 'copy a prompt', icon: 'copy', action: () => { void Clipboard.setStringAsync(projectAgentPrompt(p)).then(() => ui.toast({ text: 'prompt copied · paste it into an agent with Brief MCP', tone: 'done' })).catch(error => ui.toast({ text: String(error), tone: 'error' })); } },
    { label: 'open', icon: 'projects', action: () => nav.go({ screen: 'project', id: p.id }) },
    { label: p.pinned ? 'unpin' : 'pin', icon: 'pin', action: () => { void store.mutate('projects', 'update', { id: p.id, pinned: !p.pinned }); } },
    { label: 'rename', icon: 'edit', action: () => setEdit(p) },
    { label: 'icon and colour', icon: 'picture', action: () => setEdit(p) },
    { label: 'move to a shelf', icon: 'right', detail: shelf?.name, action: () => ui.menu('move to a shelf', store.data.shelves.map(s => ({ label: s.name, detail: s.id === p.shelf_id ? 'here now' : undefined, action: () => { void store.mutate('projects', 'update', { id: p.id, shelf_id: s.id, folder_id: s.id === p.shelf_id ? p.folder_id : null }); } }))) },
    { label: 'repo & path', icon: 'code', detail: p.repo_path ?? undefined, action: () => setEdit(p) },
    { label: 'drop project', icon: 'drop', destructive: true, action: () => { void ui.confirm({ title: `drop ${p.name}?`, body: 'its briefs stay; they just become unfiled.' }).then(ok => { if (ok) void store.defer([{ table: 'projects', verb: 'delete', row: { id: p.id } }], 'project dropped'); }); } },
  ]);
  const glitchCount = (p: Project) => store.data.briefs.filter(b => b.project_id === p.id && b.kind === 'glitch' && !b.archived && !['done', 'parked'].includes(b.state)).length;
  const tile = (p: Project) => <View key={p.id} style={{ width, gap: 6 }}><Pressable accessibilityRole="button" accessibilityLabel={`${p.name}, ${store.data.briefs.filter(b => b.project_id === p.id && !b.archived).length} briefs${p.pinned ? ', pinned' : ''}`} onPress={() => nav.go({ screen: 'project', id: p.id })} onLongPress={() => menu(p)} delayLongPress={400} style={{ width, height: width, backgroundColor: p.color, borderRadius: 20, alignItems: 'center', justifyContent: 'center' }}><ProjectIcon name={p.icon} />{!!glitchCount(p) && <View style={{ position: 'absolute', top: 6, right: 6, minWidth: 22, height: 22, paddingHorizontal: 5, flexDirection: 'row', gap: 3, borderRadius: 11, backgroundColor: colors.ground, alignItems: 'center', justifyContent: 'center' }}><Icon name="glitch" size={12} color={colors.rose} /><Text mono size={11} color={colors.rose}>{glitchCount(p)}</Text></View>}{p.pinned && <View style={{ position: 'absolute', top: 7, left: 7, width: 22, height: 22, borderRadius: 11, backgroundColor: colors.ground, alignItems: 'center', justifyContent: 'center' }}><Icon name="pin" size={12} color={colors.text} /></View>}</Pressable><View style={{ flexDirection: 'row', alignItems: 'center' }}><Text size={14} weight="medium" style={{ flex: 1 }}>{p.name}</Text><IconButton name="more" size={16} label={`options for ${p.name}`} onPress={() => menu(p)} style={{ minWidth: 26, minHeight: 26 }} /></View><Text mono muted size={11}>{store.data.briefs.filter(b => b.project_id === p.id && !b.archived).length} briefs</Text></View>;
  return <Page title={shelf?.name ?? 'projects'} count={count} onTitlePress={() => setPicker(true)} action={<><IconButton name="down" label="choose shelf" onPress={() => setPicker(true)} /><IconButton name="search" label="search everywhere" onPress={() => nav.go({ screen: 'search' })} /></>}>
    <View onLayout={event => setGridHeight(event.nativeEvent.layout.height)} {...PanResponder.create({ onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 20 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5, onPanResponderRelease: (_, g) => { if (Math.abs(g.dx) < 40 || store.data.shelves.length < 2) return; const shelves = [...store.data.shelves].sort((a,b) => a.position-b.position); const next = (shelves.findIndex(s => s.id === shelf?.id) + (g.dx < 0 ? 1 : -1) + shelves.length) % shelves.length; setShelfId(shelves[next]!.id); } }).panHandlers} style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 12, rowGap: 18 }}>
      {folders.filter(f => openFolders.includes(f.id)).map(f => <FolderLoop key={f.id} width={width * columns + 12 * (columns - 1)} height={gridHeight} cells={[cells[f.id], ...projects.filter(p => p.folder_id === f.id).map(p => cells[p.id])].filter((cell): cell is { x:number; y:number; width:number; height:number } => !!cell)} />)}
      {folders.flatMap(f => [<View key={f.id} onLayout={event => { const frame = event.nativeEvent.layout; setCells(old => JSON.stringify(old[f.id]) === JSON.stringify(frame) ? old : { ...old, [f.id]: frame }); }}><FolderTile folder={f} projects={projects.filter(p => p.folder_id === f.id)} width={width} open={openFolders.includes(f.id)} toggle={() => setOpenFolders(old => old.includes(f.id) ? old.filter(id => id !== f.id) : [...old, f.id])} menu={() => folderActions.menu(f)} /></View>, ...(openFolders.includes(f.id) ? projects.filter(p => p.folder_id === f.id).map(p => <View key={p.id} onLayout={event => { const frame = event.nativeEvent.layout; setCells(old => JSON.stringify(old[p.id]) === JSON.stringify(frame) ? old : { ...old, [p.id]: frame }); }}>{tile(p)}</View>) : [])])}
      {projects.filter(p => !p.folder_id).map(tile)}
    </View>
    {!projects.length && !folders.length && <View style={{ paddingVertical: 120, alignItems: 'center', gap: 10 }}><Icon name="projects" size={34} color={colors.quiet} /><Text size={18} color={colors.secondary}>nothing on {shelf?.name ?? 'this shelf'} yet</Text><Text mono muted size={13}>the action below makes the first project</Text></View>}
    {(create || edit) && <ProjectEditor project={edit} shelfId={shelf?.id} onClose={() => { setEdit(undefined); onCreateDone(); }} />}
    {picker && <ShelfPicker selected={shelf?.id} onSelect={setShelfId} onClose={() => setPicker(false)} />}
    {folderActions.renaming && <Sheet title="rename folder" onClose={folderActions.close}><Field accessibilityLabel="folder name" value={folderActions.name} onChangeText={folderActions.setName} autoFocus /><Button label="save" tone="live" disabled={!folderActions.name.trim()} onPress={() => { void folderActions.rename(); }} /></Sheet>}
  </Page>;
}
