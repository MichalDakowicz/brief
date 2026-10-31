import { Icon } from '../../ui/Icon';
const glyphs: Record<string, string> = {
  terminal: 'term',
  term: 'term',
  cap: 'cap',
  cube: 'cube',
  lidar: 'lidar',
  note: 'note',
  pulse: 'pulse',
  sonar: 'sonar',
  spark: 'spark',
  sun: 'sun',
  sigma: 'sigma',
  globe: 'globe',
  square: 'globe',
  sparkles: 'spark',
  file: 'note',
  layers: 'layers',
  radar: 'radar',
  audio: 'sonar',
  map: 'lidar',
  server: 'server',
  house: 'house',
};
export function ProjectGlyph({ name, size = 32 }: { name: string; size?: number }) {
  const glyph =
    name.startsWith('p-') || name === 'k-glitch' || name === 'proj' ? name : glyphs[name] ? 'p-' + glyphs[name] : null;
  return glyph ? (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <use href={'/project-icons.svg#i-' + glyph} />
    </svg>
  ) : (
    <Icon name={name} size={size} />
  );
}
