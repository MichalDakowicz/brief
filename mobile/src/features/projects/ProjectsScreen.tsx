import { useState } from 'react';
import { Pressable, View, useWindowDimensions, Platform } from 'react-native';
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
  const [picker, setPicker] = useState(false); const [edit, setEdit] = useState<Project>();
  const shelf = store.data.shelves.find(s => s.id === shelfId) ?? store.data.shelves[0];
  const projects = store.data.projects.filter(p => p.shelf_id === shelf?.id).sort((a, b) => Number(b.pinned) - Number(a.pinned) || a.position - b.position);
  const folders = store.data.folders.filter(f => f.shelf_id === shelf?.id).sort((a, b) => Number(b.pinned) - Number(a.pinned) || a.position - b.position);
  const count = store.data.briefs.filter(b => !b.archived && projects.some(p => p.id === b.project_id)).length;
  const columns = dimensions.fontScale > 1.25 ? 2 : 3;
  const width = ((Platform.OS === 'web' ? Math.min(dimensions.width, 430) : dimensions.width) - 40 - 12 * (columns - 1)) / columns;
  const menu = (p: Project) => ui.menu(p.name, [
    { label: 'open', icon: 'projects', action: () => nav.go({ screen: 'project', id: p.id }) },
    { label: p.pinned ? 'unpin' : 'pin', icon: 'pin', action: () => { void store.mutate('projects', 'update', { id: p.id, pinned: !p.pinned }); } },
    { label: 'rename', icon: 'edit', action: () => setEdit(p) },
    { label: 'icon and colour', icon: 'picture', action: () => setEdit(p) },
    { label: 'move to a shelf', icon: 'right', detail: shelf?.name, action: () => ui.menu('move to a shelf', store.data.shelves.map(s => ({ label: s.name, detail: s.id === p.shelf_id ? 'here now' : undefined, action: () => { void store.mutate('projects', 'update', { id: p.id, shelf_id: s.id, folder_id: s.id === p.shelf_id ? p.folder_id : null }); } }))) },
    { label: 'repo & path', icon: 'code', detail: p.repo_path ?? undefined, action: () => setEdit(p) },
    { label: 'drop project', icon: 'drop', destructive: true, action: () => { void ui.confirm({ title: `drop ${p.name}?`, body: 'its briefs stay; they just become unfiled.' }).then(ok => { if (ok) void store.defer([{ table: 'projects', verb: 'delete', row: { id: p.id } }], 'project dropped'); }); } },
  ]);
  const tile = (p: Project) => <View key={p.id} style={{ width, gap: 6 }}><Pressable accessibilityRole="button" accessibilityLabel={`${p.name}, ${store.data.briefs.filter(b => b.project_id === p.id && !b.archived).length} briefs${p.pinned ? ', pinned' : ''}`} onPress={() => nav.go({ screen: 'project', id: p.id })} onLongPress={() => menu(p)} delayLongPress={400} style={{ width, height: width, backgroundColor: p.color, borderRadius: 20, alignItems: 'center', justifyContent: 'center' }}><ProjectIcon name={p.icon} />{p.pinned && <View style={{ position: 'absolute', top: 8, right: 8 }}><Icon name="pin" size={12} color={colors.ground} /></View>}</Pressable><View style={{ flexDirection: 'row', alignItems: 'center' }}><Text size={14} weight="medium" style={{ flex: 1 }}>{p.name}</Text><IconButton name="more" size={16} label={`options for ${p.name}`} onPress={() => menu(p)} style={{ minWidth: 26, minHeight: 26 }} /></View><Text mono muted size={11}>{store.data.briefs.filter(b => b.project_id === p.id && !b.archived).length} briefs</Text></View>;
  return <Page title={shelf?.name ?? 'projects'} subtitle={`${count}`} onTitlePress={() => setPicker(true)} action={<><IconButton name="down" label="choose shelf" onPress={() => setPicker(true)} /><IconButton name="search" label="search everywhere" onPress={() => nav.go({ screen: 'search' })} /></>}>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>{folders.map(f => <View key={f.id} style={{ width: openFolders.includes(f.id) ? '100%' : width, borderRadius: 22, borderWidth: 1.5, borderColor: colors.edge, padding: 10, gap: 12 }}><Pressable accessibilityRole="button" accessibilityLabel={`${f.name}, folder, ${projects.filter(p => p.folder_id === f.id).length} projects`} onLongPress={() => folderActions.menu(f)} delayLongPress={400} onPress={() => setOpenFolders(old => old.includes(f.id) ? old.filter(id => id !== f.id) : [...old, f.id])}><Icon name="projects" size={32} /><Text>{f.name}</Text></Pressable><IconButton name="more" label={`options for folder ${f.name}`} onPress={() => folderActions.menu(f)} />{openFolders.includes(f.id) && <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>{projects.filter(p => p.folder_id === f.id).map(tile)}</View>}</View>)}{projects.filter(p => !p.folder_id).map(tile)}</View>
    {!projects.length && !folders.length && <View style={{ paddingVertical: 120, alignItems: 'center', gap: 10 }}><Icon name="projects" size={34} color={colors.quiet} /><Text size={18} color={colors.secondary}>nothing on {shelf?.name ?? 'this shelf'} yet</Text><Text mono muted size={13}>the action below makes the first project</Text></View>}
    {(create || edit) && <ProjectEditor project={edit} shelfId={shelf?.id} onClose={() => { setEdit(undefined); onCreateDone(); }} />}
    {picker && <ShelfPicker selected={shelf?.id} onSelect={setShelfId} onClose={() => setPicker(false)} />}
    {folderActions.renaming && <Sheet title="rename folder" onClose={folderActions.close}><Field accessibilityLabel="folder name" value={folderActions.name} onChangeText={folderActions.setName} autoFocus /><Button label="save" tone="live" disabled={!folderActions.name.trim()} onPress={() => { void folderActions.rename(); }} /></Sheet>}
  </Page>;
}
