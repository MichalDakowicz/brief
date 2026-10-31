import { Pressable, View } from 'react-native';
import type { Project } from '../../lib/model';
import { colors } from '../../design/tokens';
import { ProjectArt } from './ProjectArt';
import { Text } from '../../ui/Text';
import { IconButton } from '../../ui/IconButton';
import { useTextScale } from '../../ui/DisplayPreferences';
import { ProjectSpinner } from './ProjectGlyph';

export function ProjectHeader({ project, copy, more, edit, search, compact = false, running = false }: { project: Project; copy: () => void; more: () => void; edit: () => void; search: () => void; compact?: boolean; running?: boolean }) {
  const scale = useTextScale();
  const repo = project.repo_url?.replace(/^(?:https?:\/\/)?(?:www\.)?github\.com\//, '').replace(/\.git$/, '');
  return <View style={{ flex: compact ? 1 : undefined, minHeight: compact ? 40 : 52, flexDirection: 'row', alignItems: 'center', gap: compact ? 10 : 12 }}>
    <ProjectArt project={project} size={compact ? 32 : 50} radius={compact ? 10 : 16} glyphSize={compact ? 17 : 26} />
    <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingRight: 112 }}><Text accessibilityRole="header" size={compact ? 20 : scale > 1 ? 28 / scale : 24} weight="semibold" style={{ letterSpacing: -.48, flexShrink: 1 }}>{project.name}</Text>{compact && running && <ProjectSpinner />}</View>
      {!compact && <Pressable accessibilityRole="button" accessibilityLabel="edit repo and path" onPress={edit}>{repo || project.repo_path ? <Text mono muted size={12} numberOfLines={1}><Text mono size={12} color={colors.secondary}>{repo}</Text>{repo && project.repo_path ? ' · ' : ''}{project.repo_path}</Text> : <Text mono muted size={12}>no repo yet · <Text mono size={12} color={colors.secondary}>add repo &amp; path</Text></Text>}</Pressable>}
    </View>
    <View style={{ position: 'absolute', top: 0, right: -8, flexDirection: 'row' }}>
      <IconButton name="search" size={19} label={`search in ${project.name}`} onPress={search} style={{ minWidth: 40, minHeight: 40 }} />
      <IconButton name="copy" size={19} label="copy a prompt" onPress={copy} style={{ minWidth: 40, minHeight: 40 }} />
      <IconButton name="more" size={22} label="project options" onPress={more} style={{ minWidth: 40, minHeight: 40 }} />
    </View>
  </View>;
}
