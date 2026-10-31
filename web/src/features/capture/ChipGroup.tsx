import { useLayoutEffect, useRef, type HTMLAttributes } from 'react';
import { focusChip } from './filingKeys';

export function ChipGroup(props: HTMLAttributes<HTMLDivElement>) {
  const root = useRef<HTMLDivElement>(null),
    last = useRef(0);
  useLayoutEffect(() => {
    const buttons = [...(root.current?.querySelectorAll<HTMLButtonElement>('button.chip') ?? [])],
      active = buttons.indexOf(document.activeElement as HTMLButtonElement),
      index = active >= 0 ? active : Math.min(last.current, Math.max(0, buttons.length - 1));
    buttons.forEach((button, i) => {
      button.tabIndex = i === index ? 0 : -1;
    });
    last.current = index;
  });
  return (
    <div
      {...props}
      role="group"
      ref={root}
      onFocusCapture={(event) => {
        focusChip(event);
        const buttons = [...event.currentTarget.querySelectorAll('button.chip')];
        const target = (event.target as HTMLElement).closest('button.chip');
        last.current = Math.max(0, target ? buttons.indexOf(target) : 0);
      }}
    />
  );
}
