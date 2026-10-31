import { useEffect, useLayoutEffect, useRef, type PointerEvent } from 'react';
import { useStore } from '../../data/Store';
import { useUI } from '../../ui/UI';
import { inboxFileTargets } from './inboxGroups';
import { fileDraggedBriefs } from '../capture/fileDraggedBriefs';

export function useInboxDrag() {
  const store = useStore(),
    ui = useUI(),
    latest = useRef(store);
  const cleanup = useRef<(() => void) | null>(null),
    suppress = useRef(false);
  useLayoutEffect(() => {
    latest.current = store;
  }, [store]);
  useEffect(() => () => cleanup.current?.(), []);
  const down = (event: PointerEvent<HTMLElement>) => {
    const root = event.currentTarget,
      row = (event.target as HTMLElement).closest<HTMLElement>('[data-brief-id]');
    if (
      !row ||
      event.button !== 0 ||
      event.pointerType === 'touch' ||
      row.dataset.needsAnswer === 'true' ||
      (event.target as HTMLElement).closest('button,input,textarea,a')
    )
      return;
    cleanup.current?.();
    const selected =
      row.getAttribute('aria-selected') === 'true'
        ? [...root.querySelectorAll<HTMLElement>('[data-brief-id][aria-selected="true"]')].map(
            (r) => r.dataset.briefId!,
          )
        : [row.dataset.briefId!];
    const ids = inboxFileTargets(
      latest.current.data,
      latest.current.data.briefs.filter((b) => selected.includes(b.id)),
    ).map((b) => b.id);
    if (!ids.length) return;
    const start = { x: event.clientX, y: event.clientY };
    let ghost: HTMLElement | null = null,
      target: string | null = null;
    const clear = () =>
      document.querySelectorAll('.inbox-pin-target').forEach((node) => node.classList.remove('inbox-pin-target'));
    const finish = () => {
      ghost?.remove();
      clear();
      root.querySelectorAll('.inbox-drag-source').forEach((node) => node.classList.remove('inbox-drag-source'));
      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerup', end);
      document.removeEventListener('pointercancel', cancel);
      document.removeEventListener('keydown', escape);
      window.removeEventListener('blur', cancel);
      cleanup.current = null;
    };
    const move = (e: globalThis.PointerEvent) => {
      if (!ghost && Math.hypot(e.clientX - start.x, e.clientY - start.y) < 6) return;
      e.preventDefault();
      if (!ghost) {
        suppress.current = true;
        window.getSelection()?.removeAllRanges();
        ghost = row.cloneNode(true) as HTMLElement;
        ghost.inert = true;
        ghost.setAttribute('aria-hidden', 'true');
        ghost.classList.add('inbox-drag-ghost');
        ghost.style.width = row.offsetWidth + 'px';
        if (ids.length > 1) {
          const badge = document.createElement('span');
          badge.className = 'inbox-drag-count';
          badge.textContent = String(ids.length);
          ghost.append(badge);
        }
        document.body.append(ghost);
        root.querySelectorAll<HTMLElement>('[data-brief-id]').forEach((node) => {
          if (ids.includes(node.dataset.briefId!)) node.classList.add('inbox-drag-source');
        });
      }
      ghost.style.left = e.clientX - ghost.offsetWidth / 2 + 'px';
      ghost.style.top = e.clientY - 20 + 'px';
      clear();
      const pin = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-inbox-pin]');
      target = pin?.dataset.inboxPin ?? null;
      pin?.classList.add('inbox-pin-target');
    };
    const end = () => {
      const active = !!ghost,
        projectId = target;
      finish();
      if (active && projectId) {
        const current = latest.current;
        const eligible = inboxFileTargets(
          current.data,
          current.data.briefs.filter((b) => ids.includes(b.id)),
        );
        if (eligible.length !== ids.length) ui.toast('briefs changed · reopen filing');
        else
          void fileDraggedBriefs(current, JSON.stringify(ids), projectId)
            .then((undo) => ui.toast('filed', () => void undo().catch(ui.report)))
            .catch(ui.report);
      }
      window.setTimeout(() => {
        suppress.current = false;
      }, 0);
    };
    const cancel = () => {
      finish();
      suppress.current = false;
    };
    const escape = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        cancel();
      }
    };
    document.addEventListener('pointermove', move, { passive: false });
    document.addEventListener('pointerup', end);
    document.addEventListener('pointercancel', cancel);
    document.addEventListener('keydown', escape);
    window.addEventListener('blur', cancel);
    cleanup.current = finish;
  };
  return {
    onPointerDown: down,
    onDragStartCapture: (e: React.DragEvent) => {
      if (cleanup.current) e.preventDefault();
    },
    onClickCapture: (e: React.MouseEvent) => {
      if (suppress.current) {
        e.preventDefault();
        e.stopPropagation();
        suppress.current = false;
      }
    },
  };
}
