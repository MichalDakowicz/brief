import { kinds } from '@brief/core';
import { CaptureKindChoices, guessedKindLabel } from '@brief/ui';
import { KindGlyph } from '../../ui/KindGlyph';
import type { useCapture } from './useCapture';
import { ChipGroup } from './ChipGroup';
import { filingKeys } from './filingKeys';
export function CaptureKinds({ capture }: { capture: ReturnType<typeof useCapture> }) {
  const { draft, kind, update } = capture;
  return (
    <div className="filing-block capture-kinds">
      <div className="section-label">kind it</div>
      <ChipGroup
        className="chips"
        aria-label="kind it"
        onKeyDown={(event) => filingKeys(event, capture.shelves.step, () => void capture.submit())}
      >
        <CaptureKindChoices
          order={kinds}
          selected={draft.kind !== null || draft.text.trim() ? kind : undefined}
          guessed={draft.kind === null}
          onChoose={(value) => update({ kind: draft.kind === value ? null : value })}
          render={(choice) => <CaptureKindButton {...choice} tabIndex={choice.index === 0 ? 0 : -1} />}
        />
      </ChipGroup>
    </div>
  );
}

export function CaptureKindButton({ kind, selected, guessed, onPress, tabIndex }: {
  kind: (typeof kinds)[number]; selected: boolean; guessed: boolean; onPress: () => void; tabIndex?: number;
}) {
  return (
    <button className={'chip ' + (selected ? 'picked' : '')} aria-pressed={selected} tabIndex={tabIndex} onClick={onPress}>
      <KindGlyph kind={kind} />
      {kind}
      {guessed && <span className="guessed">{guessedKindLabel}</span>}
    </button>
  );
}
