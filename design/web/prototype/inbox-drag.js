import { state, fileRows, announce } from './inbox-state.js';
export function initInboxDrag(picked) {
  const list = document.querySelector('#inbox-list');
  let dragged = false;
  list.addEventListener('dragstart', (event) => event.preventDefault());
  list.addEventListener(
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
  list.addEventListener('pointerdown', (event) => {
    const row = event.target.closest('[data-inbox-row]');
    if (
      !row ||
      row.dataset.inboxRow === 'auth' ||
      event.button !== 0 ||
      event.target.closest('button')
    )
      return;
    const id = row.dataset.inboxRow,
      ids = (picked.has(id) ? [...picked] : [id]).filter((id) => id !== 'auth'),
      start = { x: event.clientX, y: event.clientY };
    let ghost, target;
    const clear = () =>
      document
        .querySelectorAll('.pin-target')
        .forEach((node) => node.classList.remove('pin-target'));
    const cleanup = () => {
      ghost?.remove();
      document.body.classList.remove('inbox-dragging');
      list
        .querySelectorAll('.inbox-drag-source')
        .forEach((node) => node.classList.remove('inbox-drag-source'));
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
        getSelection()?.removeAllRanges();
        document.body.classList.add('inbox-dragging');
        ghost = row.cloneNode(true);
        ghost.classList.add('inbox-drag-ghost');
        ghost.setAttribute('aria-hidden', 'true');
        ghost.inert = true;
        ghost.style.width = row.offsetWidth + 'px';
        if (ids.length > 1) {
          const count = document.createElement('span');
          count.className = 'drag-count';
          count.textContent = ids.length;
          ghost.append(count);
        }
        document.body.append(ghost);
        ids.forEach((id) =>
          list
            .querySelector(`[data-inbox-row="${CSS.escape(id)}"]`)
            ?.classList.add('inbox-drag-source'),
        );
      }
      ghost.style.left = current.clientX - ghost.offsetWidth / 2 + 'px';
      ghost.style.top = current.clientY - 20 + 'px';
      clear();
      const pin = document
        .elementFromPoint(current.clientX, current.clientY)
        ?.closest('[data-inbox-pin]');
      target = state.wide ? pin?.dataset.inboxPin : null;
      if (target) pin.classList.add('pin-target');
    };
    const end = () => {
      const didDrag = !!ghost;
      cleanup();
      if (didDrag && target) fileRows(ids, target);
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
}
