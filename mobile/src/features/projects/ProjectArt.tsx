import { Image, View } from 'react-native';
import type { Project } from '../../lib/model';
import { ProjectIcon } from '../../ui/ProjectIcon';

export function ProjectArt({ project, size, radius = 20, glyphSize = 32 }: { project: Pick<Project, 'icon' | 'color'>; size: number; radius?: number; glyphSize?: number }) {
  return <View style={{ width: size, height: size, borderRadius: radius, overflow: 'hidden', backgroundColor: project.color, alignItems: 'center', justifyContent: 'center' }}>
    {project.icon.startsWith('data:image/') ? <Image source={{ uri: project.icon }} resizeMode="cover" style={{ width: '100%', height: '100%' }} accessible={false} /> : <ProjectIcon name={project.icon} size={glyphSize} />}
  </View>;
}
