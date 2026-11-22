import { Fragment, type ReactNode } from 'react';
import { stateLabels, type Kind, type State } from '@brief/core/model';
export * from './visual';
export const projectOverviewLimit = 280;

export const folderCorner = {
  size: 20,
  cutout: 'M20 0V20H0Z',
  flap: 'M0 20V4Q0 0 4 0H20Z',
  flapColor: '#41464f',
} as const;

export const inboxSorts = ['newest first', 'oldest first', 'by type'] as const;

export function ProjectCapturePrompt({ name, draft, onPress, render }: {
  name: string;
  draft?: string;
  onPress: () => void;
  render: (props: { label: string; accessibleLabel: string; hasDraft: boolean; onPress: () => void }) => ReactNode;
}) {
  const accessibleLabel = 'drop into ' + name;
  return render({ label: draft || accessibleLabel + '…', accessibleLabel, hasDraft: Boolean(draft), onPress });
}

export function BriefAnswerAction({ optionCount, questionCount = 1, onPress, render }: {
  optionCount: number;
  questionCount?: number;
  onPress: () => void;
  render: (props: { label: string; accessibleLabel: string; onPress: () => void }) => ReactNode;
}) {
  const label = questionCount > 1
    ? questionCount + ' questions'
    : optionCount === 0 ? 'write an answer' : optionCount + (optionCount === 1 ? ' choice' : ' choices');
  return render({ label, accessibleLabel: optionCount === 0 && questionCount <= 1 ? label : 'answer, ' + label, onPress });
}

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
  state: State | 'back' | 'archive';
  onPress: () => void;
  render: (props: { label: string; onPress: () => void }) => ReactNode;
}

export function BriefStateBadge({ state, onPress, render }: BriefStateBadgeProps) {
  return render({ label: state === 'back' || state === 'archive' ? state : stateLabels[state], onPress });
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
