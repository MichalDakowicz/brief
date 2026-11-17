import { Image } from 'react-native';
import type { Project } from '../../lib/model';
import { colors } from '../../design/tokens';
import { ProjectIcon } from '../../ui/ProjectIcon';
import { usePictureURL } from '../briefs/useMedia';
import { ProjectSVG } from './ProjectSVG';

export function ProjectMark({ project, size = 32, color = colors.ground }: { project: Pick<Project, 'icon' | 'art_kind' | 'art_path'> & Partial<Pick<Project, 'art_monochrome' | 'art_original_path'>>; size?: number; color?: string }) {
  const url = usePictureURL(project.art_kind === 'picture' ? project.art_path ?? undefined : undefined);
  if (project.art_path && project.art_kind === 'svg') return <ProjectSVG path={project.art_original_path ?? project.art_path} size={size} color={color} monochrome={project.art_monochrome !== false} />;
  if (url && project.art_kind === 'picture') return <Image source={{ uri: url }} style={{ width: size, height: size, borderRadius: size / 5 }} resizeMode="cover" accessible={false} />;
  return <ProjectIcon name={project.icon} size={size} color={color} monochrome={project.art_monochrome !== false} />;
}
