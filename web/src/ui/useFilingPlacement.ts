import { useLayoutEffect, useRef } from 'react';

export function useFilingPlacement(active: boolean, target: HTMLElement | null) {
  const root = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (!active || !root.current) return;
    const pop = root.current;
    const place = () => {
      const anchor = target?.isConnected ? target.getBoundingClientRect() : null;
      const box = pop.getBoundingClientRect();
      pop.style.left =
        Math.max(8, Math.min((anchor?.right ?? innerWidth / 2 + 170) - box.width, innerWidth - box.width - 8)) + 'px';
      pop.style.top =
        Math.max(8, Math.min((anchor?.bottom ?? innerHeight / 3) + 8, innerHeight - box.height - 8)) + 'px';
    };
    const observer = new ResizeObserver(place);
    observer.observe(pop);
    place();
    window.addEventListener('resize', place);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', place);
    };
  }, [active, target]);
  return root;
}
