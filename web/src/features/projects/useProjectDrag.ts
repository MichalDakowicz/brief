import { useEffect, useRef, type PointerEvent } from 'react';

// Prototype's six-pixel pointer threshold, ghost, lane targets and insertion slot.
export function useProjectDrag(
  move: (ids: string[], group: string) => void,
  reorder: (group: string, ids: string[], before: string | null) => void,
) {
  const cleanup = useRef<(() => void) | null>(null);
  const suppress = useRef(false);
  useEffect(() => () => cleanup.current?.(), []);
  const pointerDown = (event: PointerEvent<HTMLElement>) => {
    const root = event.currentTarget;
    const row = (event.target as HTMLElement).closest<HTMLElement>('[data-brief-id]');
    const lane = row?.closest<HTMLElement>('[data-group]');
    const board = root.classList.contains('board-lanes');
    if (
      !row ||
      !lane ||
      event.button !== 0 ||
      event.pointerType === 'touch' ||
      (event.target as HTMLElement).closest('button,input,textarea,a') ||
      (!board && lane.dataset.group !== 'open')
    )
      return;
    cleanup.current?.();
    const ids =
      row.getAttribute('aria-selected') === 'true'
        ? [...root.querySelectorAll<HTMLElement>('[aria-selected="true"][data-brief-id]')].map(
            (r) => r.dataset.briefId!,
          )
        : [row.dataset.briefId!];
    const start = { x: event.clientX, y: event.clientY };
    let ghost: HTMLElement | null = null,
      slot: HTMLElement | null = null;
    let destination: { group: string; before?: string | null } | null = null;
    const sources = [...root.querySelectorAll<HTMLElement>('[data-brief-id]')].filter((r) =>
      ids.includes(r.dataset.briefId!),
    );
    const clear = () => root.querySelectorAll('.drag-over').forEach((node) => node.classList.remove('drag-over'));
    const finish = () => {
      ghost?.remove();
      slot?.remove();
      clear();
      sources.forEach((node) => node.classList.remove('project-drag-source'));
      root.classList.remove('dragging');
      document.removeEventListener('pointermove', track);
      document.removeEventListener('pointerup', end);
      document.removeEventListener('pointercancel', cancel);
      document.removeEventListener('keydown', escape);
      window.removeEventListener('blur', cancel);
      cleanup.current = null;
    };
    const track = (current: globalThis.PointerEvent) => {
      if (!ghost && Math.hypot(current.clientX - start.x, current.clientY - start.y) < 6) return;
      current.preventDefault();
      if (!ghost) {
        suppress.current = true;
        ghost = row.cloneNode(true) as HTMLElement;
        ghost.classList.add('project-row-ghost');
        ghost.inert = true;
        ghost.setAttribute('aria-hidden', 'true');
        ghost.style.width = row.getBoundingClientRect().width + 'px';
        if (ids.length > 1) {
          const count = document.createElement('span');
          count.className = 'project-drag-count';
          count.textContent = String(ids.length);
          ghost.append(count);
        }
        document.body.append(ghost);
        slot = document.createElement('div');
        slot.className = 'project-row-slot';
        sources.forEach((node) => node.classList.add('project-drag-source'));
        root.classList.add('dragging');
      }
      ghost.style.left = current.clientX - ghost.offsetWidth / 2 + 'px';
      ghost.style.top = current.clientY - 20 + 'px';
      clear();
      slot?.remove();
      destination = null;
      const hit = document.elementFromPoint(current.clientX, current.clientY);
      const target = hit?.closest<HTMLElement>('[data-group],.finished-line');
      if (target && root.parentElement?.contains(target)) {
        const group = target.classList.contains('finished-line')
          ? current.shiftKey
            ? 'parked'
            : 'done'
          : target.dataset.group!;
        const other = hit?.closest<HTMLElement>('[data-brief-id]');
        if (group === lane.dataset.group && other && !ids.includes(other.dataset.briefId!)) {
          const rect = other.getBoundingClientRect();
          const after = current.clientY > rect.top + rect.height / 2;
          const siblings = [...target.querySelectorAll<HTMLElement>('[data-brief-id]')];
          const next = siblings.slice(siblings.indexOf(other) + 1).find((r) => !ids.includes(r.dataset.briefId!));
          destination = { group, before: after ? (next?.dataset.briefId ?? null) : other.dataset.briefId! };
          other[after ? 'after' : 'before'](slot!);
        } else if (target.dataset.dropAllowed === 'true' || target.classList.contains('finished-line')) {
          destination = { group };
          target.classList.add('drag-over');
        }
      }
      const scroller = board ? root : root.closest<HTMLElement>('.pane-content');
      if (scroller) {
        const rect = scroller.getBoundingClientRect();
        if (board)
          scroller.scrollLeft += current.clientX > rect.right - 40 ? 18 : current.clientX < rect.left + 40 ? -18 : 0;
        else scroller.scrollTop += current.clientY > rect.bottom - 30 ? 12 : current.clientY < rect.top + 30 ? -12 : 0;
        const cards = hit?.closest<HTMLElement>('.brief-list');
        if (board && cards) {
          const box = cards.getBoundingClientRect();
          cards.scrollTop += current.clientY > box.bottom - 30 ? 12 : current.clientY < box.top + 30 ? -12 : 0;
        }
      }
    };
    const end = () => {
      const active = !!ghost,
        target = destination;
      finish();
      if (active && target) {
        if ('before' in target) reorder(target.group, ids, target.before ?? null);
        else move(ids, target.group);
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
    document.addEventListener('pointermove', track, { passive: false });
    document.addEventListener('pointerup', end);
    document.addEventListener('pointercancel', cancel);
    document.addEventListener('keydown', escape);
    window.addEventListener('blur', cancel);
    cleanup.current = finish;
  };
  return {
    onPointerDown: pointerDown,
    onDragStartCapture: (event: React.DragEvent) => {
      if (cleanup.current) event.preventDefault();
    },
    onClickCapture: (event: React.MouseEvent) => {
      if (suppress.current) {
        event.preventDefault();
        event.stopPropagation();
        suppress.current = false;
      }
    },
  };
}
