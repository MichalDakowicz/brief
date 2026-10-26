import type { CSSProperties } from 'react';
export type ProjectArtwork = {
  kind: 'svg' | 'picture';
  source: string;
  original: string;
  name: string;
  crop?: { x: number; y: number; size: number };
};
export function artworkMap(value: unknown): Record<string, ProjectArtwork | null> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, ProjectArtwork | null>)
    : {};
}
export function Artwork({ art }: { art: ProjectArtwork }) {
  if (!/^data:image\/(png|jpeg|webp|svg\+xml);base64,/.test(art.source)) return null;
  return art.kind === 'svg' ? (
    <span className="project-custom-svg" style={{ '--custom-project-icon': `url("${art.source}")` } as CSSProperties} />
  ) : (
    <img className="project-picture" src={art.source} alt="" />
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
  const source = new DOMParser().parseFromString(await file.text(), 'image/svg+xml').documentElement;
  if (source.tagName !== 'svg' || source.querySelector('parsererror')) throw new Error('This SVG could not be read.');
  const allowed = new Set(['svg', 'g', 'path', 'circle', 'rect', 'ellipse', 'line', 'polyline', 'polygon']),
    attrs = new Set([
      'viewBox',
      'd',
      'cx',
      'cy',
      'r',
      'rx',
      'ry',
      'x',
      'y',
      'x1',
      'x2',
      'y1',
      'y2',
      'width',
      'height',
      'points',
      'transform',
      'fill-rule',
      'clip-rule',
      'stroke-width',
      'stroke-linecap',
      'stroke-linejoin',
      'fill',
      'stroke',
    ]);
  for (const node of [source, ...source.querySelectorAll('*')]) {
    if (!allowed.has(node.tagName)) {
      node.remove();
      continue;
    }
    for (const attr of [...node.attributes]) if (!attrs.has(attr.name)) node.removeAttribute(attr.name);
    for (const attr of ['fill', 'stroke'])
      if (node.hasAttribute(attr) && node.getAttribute(attr) !== 'none') node.setAttribute(attr, 'currentColor');
  }
  source.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  const bytes = new TextEncoder().encode(new XMLSerializer().serializeToString(source));
  return {
    kind: 'svg',
    source: 'data:image/svg+xml;base64,' + btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join('')),
    original,
    name: file.name,
  };
}
