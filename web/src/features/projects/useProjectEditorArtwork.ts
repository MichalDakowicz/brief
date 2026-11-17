import { useEffect, useState } from 'react';
import type { Project } from '@brief/core';
import type { ProjectArtwork } from './projectArtworkValue';
import { loadArtwork, useProjectArtworks } from './projectArtStorage';

export function useProjectEditorArtwork(project: Project | undefined, projects: Project[]) {
  const [art, setArt] = useState<ProjectArtwork | null>(null);
  const [baseArt, setBaseArt] = useState<ProjectArtwork | null>(null);
  const gallery = useProjectArtworks(projects.filter(p => p.art_kind === 'svg'));
  useEffect(() => {
    if (!project?.art_path) return;
    let active = true;
    void loadArtwork(project, true).then(loaded => {
      if (active && loaded) { setArt(loaded); setBaseArt(loaded); }
    }, () => {});
    return () => { active = false; };
    // Artwork bytes change only when their immutable path changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project?.id, project?.art_path]);
  return { art, setArt, baseArt, gallery };
}
