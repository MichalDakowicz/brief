import { useEffect, useState } from 'react';
import { logoFrame } from '@brief/core';
export function EntryLogo({ skipped }: { skipped: boolean }) {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    if (skipped) return;
    const start = performance.now();
    let handle: number;
    const tick = () => {
      const next = performance.now() - start;
      setElapsed(next);
      if (next < 6520) handle = requestAnimationFrame(tick);
    };
    handle = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(handle);
  }, [skipped]);
  const frame = logoFrame(skipped ? 7000 : elapsed),
    cursor = elapsed >= 3400 || skipped;
  return (
    <div className="lockup" role="img" aria-label="brief">
      <svg
        width="78"
        height="78"
        viewBox="0 0 120 120"
        fill="none"
        stroke="currentColor"
        strokeWidth="9"
        strokeLinecap="butt"
        aria-hidden="true"
        style={{ overflow: 'visible' }}
      >
        {frame.whole ? (
          <path
            d="M84 12H20A8 8 0 0 0 12 20V100A8 8 0 0 0 20 108H100A8 8 0 0 0 108 100V12H84"
            strokeDasharray="474"
            strokeDashoffset={474 * (1 - frame.draw)}
          />
        ) : (
          <>
            <path d="M84 12H20A8 8 0 0 0 12 20V100A8 8 0 0 0 20 108H100A8 8 0 0 0 108 100V36" strokeLinejoin="round" />
            <g transform={'translate(' + frame.x + ' ' + frame.y + ')'}>
              <path
                d="M84 12H108V36"
                transform={'rotate(' + frame.angle + ' 108 12)'}
                stroke={frame.cornerLime ? 'var(--live)' : 'currentColor'}
              />
            </g>
          </>
        )}
        {frame.cursor > 0 && <path d="M62 79H88" strokeDasharray="26" strokeDashoffset={26 * (1 - frame.cursor)} />}
      </svg>
      <span className="wordmark" aria-hidden="true">
        {'brief'.slice(0, frame.letters)}
        {cursor && <span className="caret" />}
      </span>
    </div>
  );
}
