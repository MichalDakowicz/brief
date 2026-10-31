import { state, find, mutate, setStatus, announce } from './project-state.js';
export function initProjectDrag() {
  const list = document.querySelector('#project-list');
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
    const row = event.target.closest('[data-row]');
    if (
      !row ||
      find(row.dataset.row).status !== 'up next' ||
      event.button !== 0 ||
      event.target.closest('button:not(.grip)')
    )
      return;
    const id = row.dataset.row,
      start = { x: event.clientX, y: event.clientY };
    let ghost, slot, target, status;
    const clear = () => {
      document
        .querySelectorAll('.state-target')
        .forEach((node) => node.classList.remove('state-target'));
      document.querySelectorAll('.drop-label').forEach((node) => node.remove());
    };
    const cleanup = () => {
      ghost?.remove();
      slot?.remove();
      row.classList.remove('drag-source');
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
        ghost = row.cloneNode(true);
        ghost.classList.add('row-ghost');
        ghost.setAttribute('aria-hidden', 'true');
        const rect = row.getBoundingClientRect();
        ghost.style.width = rect.width + 'px';
        ghost.style.height = rect.height + 'px';
        document.body.append(ghost);
        slot = document.createElement('div');
        slot.className = 'row-slot';
        slot.style.height = rect.height + 'px';
        row.after(slot);
        row.classList.add('drag-source');
      }
      ghost.style.left = current.clientX - ghost.offsetWidth / 2 + 'px';
      ghost.style.top = current.clientY - 20 + 'px';
      clear();
      status = null;
      const hit = document.elementFromPoint(current.clientX, current.clientY),
        heading = hit?.closest('[data-section],#project-finished');
      if (heading) {
        const name = heading.dataset.section;
        if (name === 'on it' || heading.id === 'project-finished') {
          status = name === 'on it' ? 'on it' : current.shiftKey ? 'parked' : 'done';
          heading.classList.add('state-target');
          const label = document.createElement('span');
          label.className = 'drop-label';
          label.textContent =
            name === 'on it'
              ? "let go: you're on it"
              : current.shiftKey
                ? 'let go: parked'
                : 'let go: done · shift: parked';
          heading.append(label);
        } else if (name === 'needs you' || name === 'back') {
          target = null;
          announce(name + ' follows the agent');
        }
        return;
      }
      const other = hit?.closest('[data-row]');
      if (other && other !== row && find(other.dataset.row)?.status === 'up next') {
        const rect = other.getBoundingClientRect();
        target = { id: other.dataset.row, after: current.clientY > rect.top + rect.height / 2 };
        other[target.after ? 'after' : 'before'](slot);
      }
      const pane = document.querySelector('.project-scroll'),
        rect = pane.getBoundingClientRect();
      if (current.clientY < rect.top + 30) pane.scrollTop -= 12;
      if (current.clientY > rect.bottom - 30) pane.scrollTop += 12;
    };
    const end = () => {
      const didDrag = !!ghost;
      cleanup();
      if (didDrag && status) setStatus([id], status);
      else if (didDrag && target)
        mutate('moved ' + find(id).title, () => {
          const item = find(id),
            rows = state.rows.filter((row) => row.id !== id),
            index = rows.findIndex((row) => row.id === target.id) + (target.after ? 1 : 0);
          rows.splice(index, 0, item);
          state.rows = rows;
        });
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
