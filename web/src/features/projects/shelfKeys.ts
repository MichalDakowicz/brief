import type { KeyboardEvent } from 'react';
export function shelfKeys(e: KeyboardEvent<HTMLDivElement>) {
  if (
    e.altKey ||
    e.ctrlKey ||
    e.metaKey ||
    !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(e.key)
  )
    return;
  const buttons = [...e.currentTarget.querySelectorAll<HTMLButtonElement>('.tile-main')];
  const at = buttons.indexOf(document.activeElement as HTMLButtonElement);
  if (at < 0) return;
  e.preventDefault();
  let next = at;
  if (e.key === 'Home') next = 0;
  else if (e.key === 'End') next = buttons.length - 1;
  else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft')
    next = (at + (e.key === 'ArrowRight' ? 1 : -1) + buttons.length) % buttons.length;
  else {
    const box = buttons[at].getBoundingClientRect(),
      direction = e.key === 'ArrowDown' ? 1 : -1;
    const candidates = buttons
      .map((button, index) => ({ index, box: button.getBoundingClientRect() }))
      .filter((item) => (item.box.top - box.top) * direction > 5)
      .sort(
        (a, b) =>
          Math.abs(a.box.top - box.top) - Math.abs(b.box.top - box.top) ||
          Math.abs(a.box.left - box.left) - Math.abs(b.box.left - box.left),
      );
    next = candidates[0]?.index ?? at;
  }
  buttons[Math.max(0, Math.min(buttons.length - 1, next))]?.focus();
}
