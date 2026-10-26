import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react';

// Async filing/deletion can remove the return-focus target after its dialog closes.
export function useInboxFocus(root: RefObject<HTMLDivElement | null>) {
  const last = useRef<string | null>(null);
  useEffect(() => {
    const node = root.current;
    if (!node) return;
    const focus = (event: FocusEvent) => {
      const target = event.target as HTMLElement;
      const row = target.closest<HTMLElement>('[data-brief-id]');
      if (row) last.current = row.dataset.briefId ?? null;
      else if (!target.closest('.inbox-selection')) last.current = null;
    };
    node.addEventListener('focusin', focus);
    return () => node.removeEventListener('focusin', focus);
  }, [root]);
  useLayoutEffect(() => {
    const node = root.current;
    if (
      !last.current ||
      !node?.closest('.pane.focused') ||
      node.closest('[inert]') ||
      document.activeElement !== document.body
    )
      return;
    (
      node.querySelector<HTMLElement>('[data-brief-id="' + CSS.escape(last.current) + '"]') ??
      node.querySelector<HTMLElement>('.inbox-row[tabindex="0"]') ??
      node.querySelector<HTMLElement>('.inbox-head > button')
    )?.focus({ preventScroll: true });
  });
}
