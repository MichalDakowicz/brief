import { Fragment, type ReactNode } from 'react';
import { stateLabels, type Kind, type State } from '@brief/core/model';

export function CaptureKindChoices({ order, selected, guessed = false, onChoose, render }: {
  order: readonly Kind[];
  selected?: Kind;
  guessed?: boolean;
  onChoose: (kind: Kind) => void;
  render: (choice: { kind: Kind; selected: boolean; guessed: boolean; index: number; onPress: () => void }) => ReactNode;
}) {
  return order.map((kind, index) => (
    <Fragment key={kind}>
      {render({ kind, selected: kind === selected, guessed: kind === selected && guessed, index, onPress: () => onChoose(kind) })}
    </Fragment>
  ));
}

export function InboxEmptyState({ count, render }: {
  count: number;
  render: (copy: { title: string; detail: string }) => ReactNode;
}) {
  return count === 0 ? render({ title: 'inbox clear', detail: 'every brief has a project' }) : null;
}

export function ProjectDebriefAction({ available, render }: {
  available: boolean;
  render: (copy: { label: string; accessibleLabel: string }) => ReactNode;
}) {
  return available ? render({ label: 'debrief', accessibleLabel: 'read debrief' }) : null;
}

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
