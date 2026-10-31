import { useEffect, type RefObject } from 'react';

export function useDialogFocus(root: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null,
      surface = document.querySelector<HTMLElement>('.ui-surface'),
      wasInert = surface?.inert ?? false,
      dialog = root.current;
    if (!dialog) return;
    if (surface) surface.inert = true;
    const controls = () => [...dialog.querySelectorAll<HTMLElement>('button:not(:disabled),[tabindex="0"]')];
    (dialog.querySelector<HTMLElement>('.crop-selection') ?? controls()[0])?.focus();
    const key = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') return;
      const nodes = controls(),
        first = nodes[0],
        last = nodes.at(-1);
      if (
        !nodes.includes(document.activeElement as HTMLElement) ||
        (event.shiftKey && document.activeElement === first) ||
        (!event.shiftKey && document.activeElement === last)
      ) {
        event.preventDefault();
        (event.shiftKey ? last : first)?.focus();
      }
    };
    document.addEventListener('keydown', key, true);
    return () => {
      document.removeEventListener('keydown', key, true);
      if (surface) surface.inert = wasInert;
      if (before?.isConnected && !before.closest('[inert]')) before.focus();
    };
  }, [root]);
}
