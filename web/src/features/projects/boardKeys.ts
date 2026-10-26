import type { KeyboardEvent } from 'react';
export function boardKeys(event: KeyboardEvent<HTMLElement>, move: (ids: string[], group: string) => void) {
  if (!['ArrowLeft', 'ArrowRight', 'ArrowDown'].includes(event.key) || event.ctrlKey || event.metaKey) return;
  const target = event.target as HTMLElement;
  if (target.closest('input,textarea,[contenteditable]')) return;
  const card = target.closest<HTMLElement>('[role="option"]'),
    lane = target.closest<HTMLElement>('.board-lane');
  if (!lane) return;
  if (event.key === 'ArrowDown') {
    if (!card && !event.altKey) {
      event.preventDefault();
      lane.querySelector<HTMLElement>('[role="option"]')?.focus();
    }
    return;
  }
  const lanes = [...event.currentTarget.querySelectorAll<HTMLElement>('.board-lane')],
    at = lanes.indexOf(lane);
  const next = lanes[at + (event.key === 'ArrowRight' ? 1 : -1)];
  if (!next) return;
  event.preventDefault();
  event.stopPropagation();
  if (!card) {
    if (!event.altKey) next.querySelector<HTMLButtonElement>('h2 button')?.focus();
    return;
  }
  if (event.altKey) {
    if (next.dataset.dropAllowed !== 'true') return;
    const selected = [...event.currentTarget.querySelectorAll<HTMLElement>('[role="option"][aria-selected="true"]')];
    move(
      (card.getAttribute('aria-selected') === 'true' ? selected : [card])
        .map((row) => row.dataset.briefId!)
        .filter(Boolean),
      next.dataset.group!,
    );
    next.querySelector<HTMLButtonElement>('h2 button')?.focus();
  } else {
    const index = [...lane.querySelectorAll('[role="option"]')].indexOf(card);
    const cards = [...next.querySelectorAll<HTMLElement>('[role="option"]')];
    (cards[Math.min(index, cards.length - 1)] ?? next.querySelector<HTMLButtonElement>('h2 button'))?.focus();
  }
}
