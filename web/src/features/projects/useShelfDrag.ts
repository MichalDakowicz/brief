import { useEffect, useEffectEvent, type RefObject } from 'react';
import { useStore } from '../../data/Store';
import { useUI } from '../../ui/UI';
import { applyShelfMove, type ShelfTarget } from './shelfMove';

// Pointer ghost/slot behavior follows prototype/shelf-drag.js. The DOM ghost
// is presentation only; the committed move uses current application records.
export function useShelfDrag(grid: RefObject<HTMLDivElement | null>) {
  const store = useStore(),
    ui = useUI();
  const report = useEffectEvent(ui.report);
  const commit = useEffectEvent(async (id: string, target: ShelfTarget) => {
    const undo = await applyShelfMove(store, id, target);
    if (undo) ui.toast('moved', () => void undo().catch(ui.report));
  });
  useEffect(() => {
    const root = grid.current;
    if (!root) return;
    let cleanup = () => {},
      suppress = false;
    const click = (event: MouseEvent) => {
      if (suppress) {
        event.preventDefault();
        event.stopImmediatePropagation();
        suppress = false;
      }
    };
    const down = (event: PointerEvent) => {
      const button = (event.target as HTMLElement).closest<HTMLElement>('.tile-main'),
        origin = button?.closest<HTMLElement>('[data-shelf-id]');
      if (!button || !origin || event.button !== 0) return;
      cleanup();
      const id = origin.dataset.shelfId!,
        start = { x: event.clientX, y: event.clientY };
      let ghost: HTMLElement | undefined, slot: HTMLElement | undefined, target: ShelfTarget | undefined;
      const clearTargets = () =>
        root
          .closest('.shelf-page')
          ?.querySelectorAll('.drop-target,.drop-before,.drop-after')
          .forEach((node) => node.classList.remove('drop-target', 'drop-before', 'drop-after'));
      const move = (current: PointerEvent) => {
        if (!ghost && Math.hypot(current.clientX - start.x, current.clientY - start.y) < 6) return;
        current.preventDefault();
        if (!ghost) {
          suppress = true;
          const box = origin.getBoundingClientRect();
          ghost = origin.cloneNode(true) as HTMLElement;
          ghost.className = 'project-tile shelf-drag-ghost';
          ghost.style.width = box.width + 'px';
          ghost.inert = true;
          ghost.setAttribute('aria-hidden', 'true');
          document.body.append(ghost);
          origin.classList.add('drag-source');
          slot = document.createElement('div');
          slot.className = 'shelf-drop-slot';
          slot.style.height = box.height + 'px';
        }
        ghost.style.left = current.clientX - ghost.offsetWidth / 2 + 'px';
        ghost.style.top = current.clientY - 40 + 'px';
        target = undefined;
        slot?.remove();
        clearTargets();
        const hit = document.elementFromPoint(current.clientX, current.clientY),
          crumb = hit?.closest<HTMLElement>('[data-shelf-back]'),
          hovered = hit?.closest<HTMLElement>('[data-shelf-id]');
        if (crumb && origin.dataset.shelfType === 'project') {
          target = { id: crumb.dataset.shelfBack!, type: 'shelf' };
          crumb.classList.add('drop-target');
          return;
        }
        if (!hovered || hovered === origin || !root.contains(hovered)) return;
        if (hovered.dataset.shelfType === 'folder' && origin.dataset.shelfType === 'project') {
          target = { id: hovered.dataset.shelfId!, type: 'folder' };
          hovered.classList.add('drop-target');
          return;
        }
        if (
          hovered.dataset.shelfType !== origin.dataset.shelfType ||
          hovered.dataset.shelfBand !== origin.dataset.shelfBand
        )
          return;
        const rect = hovered.getBoundingClientRect();
        target = { id: hovered.dataset.shelfId!, type: 'tile', after: current.clientX > rect.left + rect.width / 2 };
        hovered.classList.add(target.after ? 'drop-after' : 'drop-before');
        hovered[target.after ? 'after' : 'before'](slot!);
      };
      const stop = () => {
        ghost?.remove();
        slot?.remove();
        origin.classList.remove('drag-source');
        clearTargets();
        root
          .querySelectorAll('.drop-before,.drop-after')
          .forEach((node) => node.classList.remove('drop-before', 'drop-after'));
        document.removeEventListener('pointermove', move);
        document.removeEventListener('pointerup', up);
        document.removeEventListener('pointercancel', cancel);
        document.removeEventListener('keydown', key);
      };
      const up = () => {
        if (ghost && target) void commit(id, target).catch(report);
        stop();
        setTimeout(() => {
          suppress = false;
        }, 0);
      };
      const cancel = () => {
        stop();
        suppress = false;
      };
      const key = (event: KeyboardEvent) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          cancel();
        }
      };
      cleanup = cancel;
      document.addEventListener('pointermove', move, { passive: false });
      document.addEventListener('pointerup', up);
      document.addEventListener('pointercancel', cancel);
      document.addEventListener('keydown', key);
    };
    root.addEventListener('pointerdown', down);
    root.addEventListener('click', click, true);
    const native = (event: DragEvent) => {
      if ((event.target as HTMLElement).closest('.tile-main')) event.preventDefault();
    };
    root.addEventListener('dragstart', native);
    return () => {
      cleanup();
      root.removeEventListener('pointerdown', down);
      root.removeEventListener('click', click, true);
      root.removeEventListener('dragstart', native);
    };
  }, [grid]);
}
