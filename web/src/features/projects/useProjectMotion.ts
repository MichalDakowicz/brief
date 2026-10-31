import { useLayoutEffect, useRef } from 'react';

// Prototype list FLIP: retain measured row positions, respect system reduced motion.
export function useProjectMotion(view: string, axis: string) {
  const root = useRef<HTMLDivElement>(null);
  const prior = useRef(new Map<string, { x: number; y: number; group: string }>());
  useLayoutEffect(() => {
    const node = root.current;
    if (!node) return;
    const origin = node.getBoundingClientRect();
    const current = new Map<string, { x: number; y: number; group: string }>();
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    node.querySelectorAll<HTMLElement>('[data-brief-id]').forEach((row) => {
      const rect = row.getBoundingClientRect(),
        lane = row.closest<HTMLElement>('.brief-list');
      const point = {
        x: rect.left - origin.left + (node.querySelector('.board-lanes')?.scrollLeft ?? 0),
        y: rect.top - origin.top + (lane?.scrollTop ?? 0),
        group: view + ':' + axis + ':' + (row.closest<HTMLElement>('[data-group]')?.dataset.group ?? 'archive'),
      };
      current.set(row.dataset.briefId!, point);
      const before = prior.current.get(row.dataset.briefId!);
      if (!reduced && before?.group === point.group && (before.x !== point.x || before.y !== point.y)) {
        row.getAnimations().forEach((animation) => animation.cancel());
        row.animate(
          [{ transform: `translate(${before.x - point.x}px, ${before.y - point.y}px)` }, { transform: 'none' }],
          { duration: 200, easing: 'ease-out' },
        );
      }
    });
    prior.current = current;
  });
  return root;
}
