import type { CSSProperties } from 'react';
import { normalizeProjectSVG } from '@brief/core';
import { type ProjectArtwork } from './projectArtworkValue';
export { type ProjectArtwork } from './projectArtworkValue';
export function Artwork({ art, monochrome = true }: { art: ProjectArtwork; monochrome?: boolean }) {
  if (!/^data:image\/(png|jpeg|webp|svg\+xml);base64,/.test(art.source)) return null;
  return art.kind === 'svg' && monochrome ? (
    <span className="project-custom-svg" style={{ '--custom-project-icon': `url("${art.source}")` } as CSSProperties} />
  ) : (
    <img className={art.kind === 'svg' ? 'project-custom-svg original-colours' : 'project-picture'} src={art.source} alt="" />
  );
}
export async function readProjectFile(file: File): Promise<string> {
  if (!['image/svg+xml', 'image/png', 'image/jpeg', 'image/webp'].includes(file.type))
    throw new Error('Choose an SVG, PNG, JPG or WebP picture.');
  if (file.size > 1024 * 1024) throw new Error('Choose a project picture smaller than 1 MB.');
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('The picture could not be read.'));
    reader.readAsDataURL(file);
  });
}
export async function svgArtwork(file: File, original: string): Promise<ProjectArtwork> {
  const source = normalizeProjectSVG(await file.text(), false).slice(4);
  const bytes = new TextEncoder().encode(source);
  return {
    kind: 'svg',
    source: 'data:image/svg+xml;base64,' + btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join('')),
    original,
    name: file.name,
  };
}
