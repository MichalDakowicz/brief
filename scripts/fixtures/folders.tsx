import { registerRootComponent } from 'expo';
import { useState } from 'react';
import { AccessibilityInfo, Pressable, ScrollView, View } from 'react-native';
import { useFonts } from 'expo-font';
import { Geist_400Regular } from '@expo-google-fonts/geist/400Regular';
import { Geist_500Medium } from '@expo-google-fonts/geist/500Medium';
import { Geist_600SemiBold } from '@expo-google-fonts/geist/600SemiBold';
import { GeistMono_400Regular } from '@expo-google-fonts/geist-mono/400Regular';
import { FolderTile } from '../../mobile/src/features/projects/FolderTile';
import { ShelfGrid } from '../../mobile/src/features/projects/ShelfGrid';
import { ProjectIcon } from '../../mobile/src/ui/ProjectIcon';
import { Text } from '../../mobile/src/ui/Text';
import type { Project } from '../../mobile/src/lib/model';

if (new URL(window.location.href).searchParams.get('motion') === 'reduce') AccessibilityInfo.isReduceMotionEnabled = async () => true;
const folders = ['ping', 'home'].map((id, position) => ({ id, name: id, shelf_id: 'apps', pinned: false, position }));
const projects: Project[] = ['general', 'radar', 'sonar', 'lidar', 'general', 'home server', 'notes', 'brief', 'solar', 'mathcoach'].map((name, index) => ({ id: `project-${index}`, name, color: ['#3B82F6', '#10B981', '#22D3EE', '#8B5CF6'][index % 4]!, icon: ['term', 'radar', 'sonar', 'lidar'][index % 4]!, folder_id: index < 4 ? 'ping' : index < 7 ? 'home' : null, shelf_id: 'apps', position: index, pinned: false, repo_path: null, repo_url: null, view: 'state', folded_sections: [], art_kind: null, art_path: null, art_original_path: null, art_name: null, art_crop: null }));
function Fixture() {
  const [fonts] = useFonts({ Geist_400Regular, Geist_500Medium, Geist_600SemiBold, GeistMono: GeistMono_400Regular });
  const [open, setOpen] = useState<string[]>([]); const [columns, setColumns] = useState(3); const [opened, setOpened] = useState('');
  const width = (390 - 12 * (columns - 1)) / columns;
  const tile = (project: Project) => <View style={{ width, gap: 6 }}><Pressable accessibilityRole="button" accessibilityLabel={`open ${project.name} ${project.id}`} onPress={() => setOpened(project.id)} style={{ width, height: width, borderRadius: 20, backgroundColor: project.color, alignItems: 'center', justifyContent: 'center' }}><ProjectIcon name={project.icon} /></Pressable><Text>{project.name}</Text><Text mono muted size={11}>6 briefs</Text></View>;
  return <View style={{ flex: 1, backgroundColor: '#0E0F11', alignItems: 'center' }}><ScrollView style={{ width: 430 }} contentContainerStyle={{ padding: 20, gap: 20 }}>{fonts && <>
    <Text size={26}>apps</Text><Pressable accessibilityRole="button" onPress={() => setColumns(value => value === 3 ? 2 : 3)}><Text>switch columns</Text></Pressable><Text>{`opened ${opened}`}</Text>
    <ShelfGrid width={width} columns={columns} open={open} entries={[...folders.flatMap(folder => [
      { id: folder.id, folder: true, node: <FolderTile folder={folder} projects={projects.filter(project => project.folder_id === folder.id)} width={width} open={open.includes(folder.id)} toggle={() => setOpen(old => old.includes(folder.id) ? old.filter(id => id !== folder.id) : [...old, folder.id])} menu={() => {}} /> },
      ...projects.filter(project => project.folder_id === folder.id).map((project, order) => ({ id: project.id, folderId: folder.id, order, node: tile(project) })),
    ]), ...projects.filter(project => !project.folder_id).map(project => ({ id: project.id, node: tile(project) }))]} />
  </>}</ScrollView></View>;
}
registerRootComponent(Fixture);
