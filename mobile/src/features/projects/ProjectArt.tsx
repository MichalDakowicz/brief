import { Image, View } from 'react-native';
import { SvgUri } from 'react-native-svg';
import type { Project } from '../../lib/model';
import { colors } from '../../design/tokens';
import { ProjectIcon } from '../../ui/ProjectIcon';
import { usePictureURL } from '../briefs/useMedia';

type Art = Pick<Project, 'icon' | 'color'> & Partial<Pick<Project, 'art_kind' | 'art_path'>>;

export function ProjectArt({ project, size, radius = 20, glyphSize = 32 }: { project: Art; size: number; radius?: number; glyphSize?: number }) {
  const url = usePictureURL(project.art_path ?? undefined);
  const picture = project.icon.startsWith('data:image/') ? project.icon : project.art_kind === 'picture' ? url : undefined;
  return <View style={{ width: size, height: size, borderRadius: radius, overflow: 'hidden', backgroundColor: project.color, alignItems: 'center', justifyContent: 'center' }}>
    {picture ? <Image source={{ uri: picture }} resizeMode="cover" style={{ width: '100%', height: '100%' }} accessible={false} /> : url && project.art_kind === 'svg' ? <SvgUri uri={url} width={glyphSize} height={glyphSize} color={colors.ground} /> : <ProjectIcon name={project.icon} size={glyphSize} />}
  </View>;
}
