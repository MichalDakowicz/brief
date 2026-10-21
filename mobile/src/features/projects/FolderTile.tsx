import { Pressable, View } from 'react-native';
import type { Folder, Project } from '../../lib/model';
import { colors } from '../../design/tokens';
import { Text } from '../../ui/Text';
import { Icon } from '../../ui/Icon';
import { ProjectIcon } from '../../ui/ProjectIcon';

export function FolderTile({ folder, projects, width, open, toggle, menu }: { folder: Folder; projects: Project[]; width: number; open: boolean; toggle: () => void; menu: () => void }) {
  return <View style={{ width, gap: 6 }}><Pressable accessibilityRole="button" accessibilityLabel={`${folder.name}, folder, ${projects.length} projects, ${open ? 'close' : 'open'}`} aria-expanded={open} accessibilityState={{ expanded: open }} onPress={toggle} onLongPress={menu} delayLongPress={400} style={{ width, height: width }}>
    <View style={{ position: 'absolute', left: 0, top: 0, width: '48%', height: '22%', borderTopLeftRadius: 12, borderTopRightRadius: 12, backgroundColor: colors.plate }} />
    <View style={{ position: 'absolute', left: 0, right: 0, top: '9%', bottom: 0, borderRadius: 20, borderTopLeftRadius: 0, backgroundColor: colors.plate }} />
    {!open && projects.slice(0, 3).map((project, i) => <View key={project.id} style={{ position: 'absolute', top: '14%', left: `${5 + i * 16}%`, width: '58%', aspectRatio: 1, borderRadius: 12, backgroundColor: project.color, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: `${(i - 1) * 10}deg` }], boxShadow: '0 2px 6px rgba(0,0,0,.3)' }}><ProjectIcon name={project.icon} size={22} /></View>)}
    <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: open ? '40%' : '48%', borderTopLeftRadius: 12, borderTopRightRadius: 12, borderBottomLeftRadius: 20, borderBottomRightRadius: 20, backgroundColor: '#2A2E34', justifyContent: 'flex-end', padding: 10, boxShadow: '0 -8px 16px rgba(0,0,0,.4)' }}><Text mono size={12} color={colors.secondary}>{projects.length}</Text></View>
    {open && <View style={{ position: 'absolute', right: 8, top: 12 }}><Icon name="close" size={16} /></View>}
  </Pressable><Text size={14} weight="medium" onPress={toggle}>{folder.name}</Text><Text mono muted size={11} onPress={menu}>{open ? `close ${folder.name}` : `folder · ${projects.length}`}</Text></View>;
}
