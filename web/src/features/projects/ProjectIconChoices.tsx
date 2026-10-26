import type { RefObject } from 'react';
import { Artwork, type ProjectArtwork } from './ProjectArtwork';
import { ProjectGlyph } from './ProjectGlyph';
const icons = [
  'p-sun',
  'p-term',
  'p-radar',
  'p-pulse',
  'p-globe',
  'p-house',
  'p-note',
  'p-cube',
  'p-spark',
  'p-layers',
  'p-server',
  'p-sigma',
  'p-cap',
  'p-lidar',
  'p-sonar',
];

export function ProjectIconChoices({
  icon,
  choose,
  art,
  upload,
  readFile,
  recrop,
  gallery,
  chooseArt,
}: {
  icon: string;
  choose: (value: string) => void;
  art: ProjectArtwork | null;
  upload: RefObject<HTMLInputElement | null>;
  readFile: (file?: File) => Promise<void>;
  recrop: () => void;
  gallery: ProjectArtwork[];
  chooseArt: (art: ProjectArtwork) => void;
}) {
  return (
    <div className="project-icons">
      {icons.map((value) => (
        <button
          type="button"
          key={value}
          aria-label={value}
          aria-pressed={!art && icon === value}
          onClick={() => choose(value)}
        >
          <ProjectGlyph name={value} size={20} />
        </button>
      ))}
      {gallery.map((item) => (
        <button
          type="button"
          key={item.source}
          className="project-upload mine"
          aria-label={'uploaded icon ' + item.name}
          aria-pressed={art?.source === item.source}
          onClick={() => chooseArt(item)}
        >
          <Artwork art={item} />
        </button>
      ))}
      {art?.kind === 'picture' && (
        <button
          type="button"
          className="project-upload mine"
          aria-label={art.name}
          aria-pressed="true"
          onClick={recrop}
        >
          <Artwork art={art} />
        </button>
      )}
      <button
        type="button"
        className="project-upload"
        aria-label="Upload project icon"
        onClick={() => upload.current?.click()}
      >
        <svg
          width="17"
          height="17"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <use href="/project-icons.svg#i-upload" />
        </svg>
      </button>
      <input
        ref={upload}
        type="file"
        hidden
        accept="image/svg+xml,image/png,image/jpeg,image/webp"
        onChange={(e) => {
          void readFile(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
    </div>
  );
}
