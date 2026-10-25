import { state, find, announce } from './project-state.js';
import { moveBoardCards } from './project-board.js';
export function initBoardDrag(board, picked) {
  let dragged = false;
  board.addEventListener('dragstart', (event) => event.preventDefault());
  board.addEventListener(
    'click',
    (event) => {
      if (dragged) {
        event.preventDefault();
        event.stopImmediatePropagation();
        dragged = false;
      }
    },
    true,
  );
  board.addEventListener('pointerdown', (event) => {
    const card = event.target.closest('[data-card]');
    if (!card || event.button !== 0 || event.target.closest('button')) return;
    const id = card.dataset.card,
      ids = picked.has(id) ? [...picked] : [id],
      start = { x: event.clientX, y: event.clientY };
    let ghost, target;
    const clear = () =>
      board
        .querySelectorAll('.lane-target,.lane-disabled')
        .forEach((node) => node.classList.remove('lane-target', 'lane-disabled'));
    const cleanup = () => {
      ghost?.remove();
      board.classList.remove('board-dragging');
      board
        .querySelectorAll('.card-drag-source,.lane-drop-label')
        .forEach((node) =>
          node.classList.contains('lane-drop-label')
            ? node.remove()
            : node.classList.remove('card-drag-source'),
        );
      clear();
      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerup', end);
      document.removeEventListener('pointercancel', cancel);
      document.removeEventListener('keydown', escape);
    };
    const move = (current) => {
      if (!ghost && Math.hypot(current.clientX - start.x, current.clientY - start.y) < 6) return;
      if (!ghost) {
        dragged = true;
        ghost = card.cloneNode(true);
        ghost.classList.add('board-ghost');
        ghost.setAttribute('aria-hidden', 'true');
        ghost.inert = true;
        ghost.style.width = card.offsetWidth + 'px';
        if (ids.length > 1) {
          const count = document.createElement('span');
          count.className = 'board-drag-count';
          count.textContent = ids.length;
          ghost.append(count);
        }
        document.body.append(ghost);
        board.classList.add('board-dragging');
        ids.forEach((key) =>
          board
            .querySelector(`[data-card="${CSS.escape(key)}"]`)
            ?.classList.add('card-drag-source'),
        );
      }
      ghost.style.left = current.clientX - ghost.offsetWidth / 2 + 'px';
      ghost.style.top = current.clientY - 20 + 'px';
      clear();
      board.querySelectorAll('.lane-drop-label').forEach((node) => node.remove());
      target = null;
      if (state.boardAxis !== 'kinds')
        board.querySelectorAll('[data-lane="needs you"],[data-lane="back"]').forEach((node) => {
          node.classList.add('lane-disabled');
          const text = document.createElement('span');
          text.className = 'lane-drop-label';
          text.textContent = 'agents move these';
          node.append(text);
        });
      const lane = document
        .elementFromPoint(current.clientX, current.clientY)
        ?.closest('[data-lane]');
      if (
        lane &&
        (state.boardAxis === 'kinds' || !['needs you', 'back'].includes(lane.dataset.lane))
      ) {
        target = lane.dataset.lane;
        lane.classList.add('lane-target');
        const label = document.createElement('span');
        label.className = 'lane-drop-label';
        label.textContent =
          target === 'on it' ? "let go: you're on it · no agent starts" : 'let go: ' + target;
        lane.append(label);
      }
      const rect = board.getBoundingClientRect();
      if (current.clientX > rect.right - 40) board.scrollLeft += 18;
      if (current.clientX < rect.left + 40) board.scrollLeft -= 18;
    };
    const end = () => {
      const didDrag = !!ghost;
      cleanup();
      if (didDrag && target) moveBoardCards(ids, target);
      if (dragged)
        setTimeout(() => {
          dragged = false;
        }, 0);
    };
    const cancel = () => {
      cleanup();
      dragged = false;
      announce('move cancelled');
    };
    const escape = (current) => {
      if (current.key === 'Escape') {
        current.preventDefault();
        cancel();
      }
    };
    document.addEventListener('pointermove', move);
    document.addEventListener('pointerup', end);
    document.addEventListener('pointercancel', cancel);
    document.addEventListener('keydown', escape);
  });
  board.addEventListener(
    'wheel',
    (event) => {
      if (event.shiftKey && Math.abs(event.deltaY) > Math.abs(event.deltaX)) {
        event.preventDefault();
        board.scrollLeft += event.deltaY;
      }
    },
    { passive: false },
  );
}
