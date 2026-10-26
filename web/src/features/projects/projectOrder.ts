import type { Project } from '@brief/core';
export function projectInsertion(siblings: Project[]) {
  const ordered = siblings.slice().sort((a, b) => Number(b.pinned) - Number(a.pinned) || a.position - b.position);
  const position = ordered.filter((project) => project.pinned).length;
  return {
    position,
    updates: ordered
      .map((project, index) => ({ id: project.id, position: index < position ? index : index + 1 }))
      .filter((row) => siblings.find((project) => project.id === row.id)?.position !== row.position),
  };
}
