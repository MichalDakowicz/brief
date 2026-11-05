import type { Folder, Project, Shelf } from '@brief/core';

export function shelfGroups(projects: Project[], folders: Folder[], shelves: Shelf[], all: boolean) {
  const ids = all
    ? [
        ...new Set([
          ...shelves
            .slice()
            .sort((a, b) => a.position - b.position)
            .map((s) => s.id),
          ...folders.map((f) => f.shelf_id),
          ...projects.map((p) => p.shelf_id),
        ]),
      ]
    : ['selected'];
  return ids.map((id) => ({
    id,
    folders: folders.filter((f) => !all || f.shelf_id === id).sort((a, b) => a.position - b.position),
    projects: projects
      .filter((p) => !all || p.shelf_id === id)
      .sort((a, b) => Number(b.pinned) - Number(a.pinned) || a.position - b.position),
  }));
}
