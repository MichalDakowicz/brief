import { Image } from 'react-native';
import { SvgUri } from 'react-native-svg';
import type { Project } from '../../lib/model';
import { colors } from '../../design/tokens';
import { ProjectIcon } from '../../ui/ProjectIcon';
import { usePictureURL } from '../briefs/useMedia';

export function ProjectMark({ project, size = 32, color = colors.ground }: { project: Pick<Project, 'icon' | 'art_kind' | 'art_path'>; size?: number; color?: string }) {
  const url = usePictureURL(project.art_path ?? undefined);
  if (url && project.art_kind === 'svg') return <SvgUri uri={url} width={size} height={size} color={color} />;
  if (url && project.art_kind === 'picture') return <Image source={{ uri: url }} style={{ width: size, height: size, borderRadius: size / 5 }} resizeMode="cover" accessible={false} />;
  return <ProjectIcon name={project.icon} size={size} color={color} />;
}
