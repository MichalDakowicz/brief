import type { Project } from '@brief/core';
export type ProjectArtwork = {
  kind: 'svg' | 'picture';
  source: string;
  original: string;
  name: string;
  crop?: { x: number; y: number; size: number };
  path?: string;
  originalPath?: string;
};
export function validProjectArtwork(value: unknown): value is ProjectArtwork {
  if (!value || typeof value !== 'object') return false;
  const art = value as ProjectArtwork;
  if (
    !['svg', 'picture'].includes(art.kind) ||
    typeof art.source !== 'string' ||
    typeof art.original !== 'string' ||
    typeof art.name !== 'string'
  )
    return false;
  if (
    !/^data:image\/(png|jpeg|webp|svg\+xml);base64,/.test(art.source) ||
    !/^data:image\/(png|jpeg|webp|svg\+xml);base64,/.test(art.original)
  )
    return false;
  return (
    !art.crop ||
    (Object.values(art.crop).length === 3 &&
      [art.crop.x, art.crop.y, art.crop.size].every((n) => typeof n === 'number' && Number.isFinite(n)) &&
      art.crop.x >= 0 &&
      art.crop.y >= 0 &&
      art.crop.size > 0)
  );
}

export type ArtColumns = Pick<Project, 'art_kind' | 'art_path' | 'art_original_path' | 'art_name' | 'art_crop'>;
export const noArtColumns: ArtColumns = {
  art_kind: null,
  art_path: null,
  art_original_path: null,
  art_name: null,
  art_crop: null,
};
