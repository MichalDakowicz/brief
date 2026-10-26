import type { Project } from '@brief/core';
import { useStore } from '../../data/Store';
import { Artwork, artworkMap } from './ProjectArtwork';
import { ProjectGlyph } from './ProjectGlyph';
export function FolderArt({ id, opened, projects }: { id: string; opened: boolean; projects: Project[] }) {
  const store = useStore(),
    children = projects.filter((project) => project.folder_id === id),
    artwork = artworkMap(store.data.user_settings[0]?.preferences.webProjectArt);
  return (
    <div className="folder-art">
      <span className="folder-tab-back" />
      <div className="folder-back" />
      {!opened &&
        children.slice(0, 3).map((project, index) => (
          <i
            key={project.id}
            style={{
              background: project.color,
              transform: `rotate(${[-7, 3, -2][index]}deg)`,
              left: 8 + index * 14 + '%',
            }}
          >
            {artwork[project.id] ? (
              <Artwork art={artwork[project.id]!} />
            ) : (
              <ProjectGlyph name={project.icon} size={17} />
            )}
          </i>
        ))}
      <div className="folder-front" />
      <span className="folder-count">{children.length}</span>
    </div>
  );
}
