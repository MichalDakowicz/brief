import { kinds } from '@brief/core';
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
        {kinds.map((value, index) => (
          <button
            key={value}
            className={'chip ' + (kind === value && (draft.kind !== null || draft.text.trim()) ? 'picked' : '')}
            aria-pressed={kind === value && !!(draft.kind !== null || draft.text.trim())}
            tabIndex={index === 0 ? 0 : -1}
            onClick={() => update({ kind: draft.kind === value ? null : value })}
          >
            <KindGlyph kind={value} />
            {value}
            {kind === value && draft.kind === null && draft.text.trim() && <span className="guessed">guessed</span>}
          </button>
        ))}
      </ChipGroup>
    </div>
  );
}
