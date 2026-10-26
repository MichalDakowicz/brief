import type { ProjectArtwork } from './ProjectArtwork';

export function projectIconGallery(saved: unknown, projects: unknown, added?: ProjectArtwork | null): ProjectArtwork[] {
  const entries = [
    ...(Array.isArray(saved) ? saved : []),
    ...(projects && typeof projects === 'object' && !Array.isArray(projects) ? Object.values(projects) : []),
    added,
  ];
  const unique = new Map<string, ProjectArtwork>();
  for (const value of entries) {
    if (!value || typeof value !== 'object') continue;
    const art = value as ProjectArtwork;
    if (
      art.kind !== 'svg' ||
      typeof art.source !== 'string' ||
      !art.source.startsWith('data:image/svg+xml;base64,') ||
      typeof art.name !== 'string'
    )
      continue;
    unique.set(art.source, art);
  }
  return [...unique.values()].slice(-12);
}
