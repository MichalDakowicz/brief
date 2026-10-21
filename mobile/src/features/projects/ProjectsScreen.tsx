import { useState } from 'react';
import { Pressable, View, useWindowDimensions, Platform } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { useData } from '../data/DataProvider';
import { useNavigation } from '../navigation/Navigation';
import { Page } from '../../ui/Page';
import { Text } from '../../ui/Text';
import { Icon } from '../../ui/Icon';
import { IconButton } from '../../ui/IconButton';
import { useUI } from '../../ui/UIProvider';
import { colors } from '../../design/tokens';
import { ProjectEditor } from './ProjectEditor';
import type { Project } from '../../lib/model';

export function ProjectsScreen({ create, onCreateDone }: { create: boolean; onCreateDone: () => void }) {
  const store = useData(); const nav = useNavigation(); const ui = useUI(); const dimensions = useWindowDimensions();
  const [shelfId, setShelfId] = useState<string>(); const [edit, setEdit] = useState<Project>(); const [openFolders, setOpenFolders] = useState<string[]>([]);
  const shelf = store.data.shelves.find(s => s.id === shelfId) ?? store.data.shelves[0];
  const projects = store.data.projects.filter(p => p.shelf_id === shelf?.id).sort((a, b) => Number(b.pinned) - Number(a.pinned) || a.position - b.position);
  const folders = store.data.folders.filter(f => f.shelf_id === shelf?.id);
  const columns = dimensions.fontScale > 1.25 ? 2 : 3;
  const width = ((Platform.OS === 'web' ? Math.min(dimensions.width, 430) : dimensions.width) - 40 - 12 * (columns - 1)) / columns;
  const menu = (p: Project) => ui.menu(p.name, [
    { label: 'open', icon: 'projects', action: () => nav.go({ screen: 'project', id: p.id }) },
    { label: 'edit', icon: 'edit', action: () => setEdit(p) },
    { label: p.pinned ? 'unpin' : 'pin', icon: 'pin', action: () => { void store.mutate('projects', 'update', { id: p.id, pinned: !p.pinned }); } },
    { label: 'copy a prompt', icon: 'copy', action: () => { void Clipboard.setStringAsync([p.name, p.repo_url, p.repo_path, ...store.data.briefs.filter(b => b.project_id === p.id && b.state === 'open' && !b.archived).map(b => b.text)].filter(Boolean).join('\n')).then(() => ui.toast({ text: 'copied' })); } },
    { label: 'drop project', icon: 'drop', destructive: true, action: () => { void ui.confirm({ title: `drop ${p.name}?`, body: 'its briefs stay; they just become unfiled.' }).then(ok => { if (ok) void store.mutate('projects', 'delete', { id: p.id }); }); } },
  ]);
  const tile = (p: Project) => <View key={p.id} style={{ width, gap: 6 }}><Pressable accessibilityRole="button" accessibilityLabel={`${p.name}, ${store.data.briefs.filter(b => b.project_id === p.id && !b.archived).length} briefs${p.pinned ? ', pinned' : ''}`} onPress={() => nav.go({ screen: 'project', id: p.id })} onLongPress={() => menu(p)} delayLongPress={400} style={{ width, height: width, backgroundColor: p.color, borderRadius: 20, alignItems: 'center', justifyContent: 'center' }}><Icon name="terminal" size={32} color={colors.ground} />{p.pinned && <View style={{ position: 'absolute', top: 8, right: 8 }}><Icon name="pin" size={12} color={colors.ground} /></View>}</Pressable><View style={{ flexDirection: 'row', alignItems: 'center' }}><Text size={14} weight="medium" style={{ flex: 1 }}>{p.name}</Text><IconButton name="more" size={16} label={`options for ${p.name}`} onPress={() => menu(p)} style={{ minWidth: 26, minHeight: 26 }} /></View><Text mono muted size={11}>{store.data.briefs.filter(b => b.project_id === p.id && !b.archived).length} briefs</Text></View>;
  return <Page title={shelf?.name ?? 'projects'} action={<><IconButton name="down" label="choose shelf" onPress={() => ui.menu('shelves', store.data.shelves.map(s => ({ label: s.name, action: () => setShelfId(s.id) })))} /><IconButton name="search" label="search everywhere" onPress={() => nav.go({ screen: 'search' })} /></>}>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>{folders.map(f => <View key={f.id} style={{ width: openFolders.includes(f.id) ? '100%' : width, borderRadius: 22, borderWidth: 1.5, borderColor: colors.edge, padding: 10, gap: 12 }}><Pressable accessibilityRole="button" accessibilityLabel={`${f.name}, folder, ${projects.filter(p => p.folder_id === f.id).length} projects`} onPress={() => setOpenFolders(old => old.includes(f.id) ? old.filter(id => id !== f.id) : [...old, f.id])}><Icon name="projects" size={32} /><Text>{f.name}</Text></Pressable>{openFolders.includes(f.id) && <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>{projects.filter(p => p.folder_id === f.id).map(tile)}</View>}</View>)}{projects.filter(p => !p.folder_id).map(tile)}</View>
    {!projects.length && <View style={{ paddingVertical: 120, alignItems: 'center', gap: 10 }}><Icon name="projects" size={34} color={colors.quiet} /><Text size={18} color={colors.secondary}>nothing on {shelf?.name ?? 'this shelf'} yet</Text><Text mono muted size={13}>the action below makes the first project</Text></View>}
    {(create || edit) && <ProjectEditor project={edit} shelfId={shelf?.id} onClose={() => { setEdit(undefined); onCreateDone(); }} />}
  </Page>;
}
