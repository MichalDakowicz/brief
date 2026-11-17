import { useLayoutEffect, useRef } from 'react';

type Point = { x: number; y: number; group: string };

// Prototype list FLIP: retain measured row positions, respect system reduced motion.
export function useProjectMotion(view: string, axis: string) {
  const root = useRef<HTMLDivElement>(null);
  const prior = useRef(new Map<string, Point>());
  const frame = useRef({ origin: 0, scroll: 0, top: 0, bottom: 0, view, axis });
  useLayoutEffect(() => {
    const node = root.current;
    if (!node) return;
    let origin = node.getBoundingClientRect();
    const current = new Map<string, Point>();
    const animations: Animation[] = [];
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const rows = [...node.querySelectorAll<HTMLElement>('[data-brief-id]')];
    const scroller = node.closest<HTMLElement>('.pane-content');
    // Keep the first visible existing row steady when a reader is below capture.
    const old = frame.current;
    const anchor =
      scroller &&
      view !== 'board' &&
      old.view === view &&
      old.axis === axis &&
      (node.querySelector('.compact,.project-capture-prompt')?.getBoundingClientRect().bottom ?? Infinity) <
        scroller.getBoundingClientRect().top
        ? rows.find((row) => {
            const before = prior.current.get(row.dataset.briefId!);
            return before && before.y + old.origin >= old.top && before.y + old.origin < old.bottom;
          })
        : undefined;
    if (anchor && scroller) {
      const before = prior.current.get(anchor.dataset.briefId!)!;
      const y = anchor.getBoundingClientRect().top - origin.top;
      scroller.scrollTop = old.scroll + y - before.y;
      origin = node.getBoundingClientRect();
    }
    rows.forEach((row) => {
      const rect = row.getBoundingClientRect(),
        lane = row.closest<HTMLElement>('.brief-list');
      const point = {
        x: rect.left - origin.left + (node.querySelector('.board-lanes')?.scrollLeft ?? 0),
        y: rect.top - origin.top + (lane?.scrollTop ?? 0),
        group: view + ':' + axis + ':' + (row.closest<HTMLElement>('[data-group]')?.dataset.group ?? 'archive'),
      };
      current.set(row.dataset.briefId!, point);
      const before = prior.current.get(row.dataset.briefId!);
      if (!anchor && !reduced && before?.group === point.group && (before.x !== point.x || before.y !== point.y)) {
        animations.push(
          row.animate(
            [{ transform: `translate(${before.x - point.x}px, ${before.y - point.y}px)` }, { transform: 'none' }],
            { duration: 200, easing: 'ease-out' },
          ),
        );
      }
    });
    prior.current = current;
    const viewport = scroller?.getBoundingClientRect();
    frame.current = {
      origin: origin.top,
      scroll: scroller?.scrollTop ?? 0,
      top: viewport?.top ?? 0,
      bottom: viewport?.bottom ?? 0,
      view,
      axis,
    };
    const scroll = () => {
      if (!scroller) return;
      frame.current.origin -= scroller.scrollTop - frame.current.scroll;
      frame.current.scroll = scroller.scrollTop;
    };
    scroller?.addEventListener('scroll', scroll);
    // Remove our transforms before the next render measures layout again.
    return () => {
      animations.forEach((animation) => animation.cancel());
      scroller?.removeEventListener('scroll', scroll);
    };
  });
  return root;
}
