import type { Project } from '@brief/core';
import { folderCorner } from '@brief/ui';
import { Artwork } from './ProjectArtwork';
import { useProjectArtworks } from './projectArtStorage';
import { ProjectGlyph } from './ProjectGlyph';
export function FolderArt({ id, opened, projects }: { id: string; opened: boolean; projects: Project[] }) {
  const children = projects.filter((project) => project.folder_id === id),
    artwork = useProjectArtworks(children);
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
              <Artwork art={artwork[project.id]!} monochrome={project.art_monochrome !== false} />
            ) : (
              <ProjectGlyph name={project.icon} size={17} />
            )}
          </i>
        ))}
      <div className="folder-front">
        <svg className="folder-corner" width={folderCorner.size} height={folderCorner.size}
          viewBox="0 0 20 20" aria-hidden="true">
          <path d={folderCorner.cutout} fill="var(--ground)" />
          <path d={folderCorner.flap} fill={folderCorner.flapColor} />
        </svg>
      </div>
      <span className="folder-count">{children.length}</span>
    </div>
  );
}
