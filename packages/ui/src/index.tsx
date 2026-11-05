import type { ReactNode } from 'react';
import { stateLabels, type State } from '@brief/core/model';

interface BriefStateBadgeProps {
  state: State | 'back';
  onPress: () => void;
  render: (props: { label: string; onPress: () => void }) => ReactNode;
}

export function BriefStateBadge({ state, onPress, render }: BriefStateBadgeProps) {
  return render({ label: state === 'back' ? 'back' : stateLabels[state], onPress });
}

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
