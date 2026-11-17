import { Image, View } from 'react-native';
import type { Project } from '../../lib/model';
import { ProjectIcon } from '../../ui/ProjectIcon';
import { usePictureURL } from '../briefs/useMedia';
import { ProjectSVG } from './ProjectSVG';

type Art = Pick<Project, 'icon' | 'color'> & Partial<Pick<Project, 'art_kind' | 'art_path' | 'art_original_path' | 'art_monochrome'>>;

export function ProjectArt({ project, size, radius = 20, glyphSize = 32 }: { project: Art; size: number; radius?: number; glyphSize?: number }) {
  const url = usePictureURL(project.art_kind === 'picture' ? project.art_path ?? undefined : undefined);
  const picture = project.icon.startsWith('data:image/') ? project.icon : project.art_kind === 'picture' ? url : undefined;
  return <View style={{ width: size, height: size, borderRadius: radius, overflow: 'hidden', backgroundColor: project.color, alignItems: 'center', justifyContent: 'center' }}>
    {picture ? <Image source={{ uri: picture }} resizeMode="cover" style={{ width: '100%', height: '100%' }} accessible={false} /> : project.art_path && project.art_kind === 'svg' ? <ProjectSVG path={project.art_original_path ?? project.art_path} size={glyphSize} monochrome={project.art_monochrome !== false} /> : <ProjectIcon name={project.icon} size={glyphSize} monochrome={project.art_monochrome !== false} />}
  </View>;
}
