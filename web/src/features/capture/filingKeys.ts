import type { KeyboardEvent } from 'react';

// Ported from prototype/capture-fileit.js: roving focus follows actual wrapped
// rows rather than assuming a fixed number of project/kind chips per row.
export function filingKeys(event: KeyboardEvent<HTMLElement>, step: (direction: number) => void, submit: () => void) {
  const group = event.currentTarget,
    root = group.closest('.dump-layout'),
    buttons = [...group.querySelectorAll<HTMLButtonElement>('button.chip')],
    current = buttons.indexOf(document.activeElement as HTMLButtonElement);
  if (current < 0) return;
  const key = event.key;
  if (key === 'Tab') {
    const projects = root?.querySelector<HTMLElement>('[aria-label="file it"]'),
      kinds = root?.querySelector<HTMLElement>('[aria-label="kind it"]'),
      target = event.shiftKey
        ? group === projects
          ? root?.querySelector<HTMLElement>('[data-capture]')
          : projects?.querySelector<HTMLElement>('[tabindex="0"]')
        : group === projects
          ? kinds?.querySelector<HTMLElement>('[tabindex="0"]')
          : root?.querySelector<HTMLElement>('.lately [role="option"][tabindex="0"]');
    if (target) {
      event.preventDefault();
      target.focus();
    }
    return;
  }
  if (key === 'Enter') {
    event.preventDefault();
    submit();
    return;
  }
  if (key === '[' || key === ']') {
    event.preventDefault();
    step(key === ']' ? 1 : -1);
    return;
  }
  if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(key)) return;
  event.preventDefault();
  let index = current;
  if (key === 'Home') index = 0;
  else if (key === 'End') index = buttons.length - 1;
  else if (key === 'ArrowLeft' || key === 'ArrowRight')
    index = (current + (key === 'ArrowRight' ? 1 : -1) + buttons.length) % buttons.length;
  else {
    const box = buttons[current].getBoundingClientRect();
    const candidates = buttons
      .map((button, i) => ({ box: button.getBoundingClientRect(), i }))
      .filter((item) => (key === 'ArrowDown' ? item.box.top > box.top + 2 : item.box.top < box.top - 2))
      .sort(
        (a, b) =>
          Math.abs(a.box.top - box.top) - Math.abs(b.box.top - box.top) ||
          Math.abs(a.box.left - box.left) - Math.abs(b.box.left - box.left),
      );
    index = candidates[0]?.i ?? current;
  }
  buttons.forEach((button, i) => {
    button.tabIndex = i === index ? 0 : -1;
  });
  buttons[index]?.focus();
}

export function focusChip(event: React.FocusEvent<HTMLElement>) {
  const target = (event.target as HTMLElement).closest('button.chip');
  if (!target) return;
  event.currentTarget.querySelectorAll<HTMLButtonElement>('button.chip').forEach((button) => {
    button.tabIndex = button === target ? 0 : -1;
  });
}
