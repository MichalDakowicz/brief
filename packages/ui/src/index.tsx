import type { ReactNode } from 'react';

interface ProjectTileIndicatorsProps {
  pinned: boolean;
  glitches: number;
  renderPin: () => ReactNode;
  renderGlitches: (count: number) => ReactNode;
}

export function ProjectTileIndicators({
  pinned,
  glitches,
  renderPin,
  renderGlitches,
}: ProjectTileIndicatorsProps) {
  return (
    <>
      {pinned && renderPin()}
      {glitches > 0 && renderGlitches(glitches)}
    </>
  );
}
