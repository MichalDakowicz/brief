import { state, find, band, mutate, update } from './shelf-state.js';
export function initDrag() {
  const grid = document.querySelector('#shelf-grid');
  let dragged = false;
  grid.addEventListener('dragstart', (event) => event.preventDefault());
  grid.addEventListener(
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
  grid.addEventListener('pointerdown', (event) => {
    const button = event.target.closest('[data-tile]');
    if (!button || event.button !== 0) return;
    const item = find(button.dataset.tile),
      origin = button.closest('.pt'),
      start = { x: event.clientX, y: event.clientY };
    let ghost,
      slot,
      target,
      folder,
      crumb = false;
    const cleanup = () => {
      ghost?.remove();
      slot?.remove();
      origin.classList.remove('drag-source');
      document
        .querySelectorAll('.drop-target')
        .forEach((node) => node.classList.remove('drop-target'));
      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerup', end);
      document.removeEventListener('pointercancel', cancel);
    };
    const move = (current) => {
      if (!ghost && Math.hypot(current.clientX - start.x, current.clientY - start.y) < 6) return;
      if (!ghost) {
        dragged = true;
        ghost = origin.cloneNode(true);
        ghost.className = 'pt drag-ghost';
        const rect = origin.getBoundingClientRect();
        ghost.style.width = rect.width + 'px';
        document.body.append(ghost);
        origin.classList.add('drag-source');
        slot = document.createElement('div');
        slot.className = 'drop-slot';
        slot.style.height = rect.height + 'px';
        origin.after(slot);
      }
      ghost.style.left = current.clientX - ghost.offsetWidth / 2 + 'px';
      ghost.style.top = current.clientY - 40 + 'px';
      document
        .querySelectorAll('.drop-target')
        .forEach((node) => node.classList.remove('drop-target'));
      const hit = document.elementFromPoint(current.clientX, current.clientY);
      folder = null;
      crumb = false;
      if (hit?.closest('#shelf-heading') && state.folder && !item.folder) {
        crumb = true;
        document.querySelector('#shelf-heading').classList.add('drop-target');
        return;
      }
      const hovered = hit?.closest('[data-id]');
      if (!hovered || hovered === origin) return;
      const other = find(hovered.dataset.id);
      if (other.folder && !item.folder) {
        folder = other.id;
        hovered.classList.add('drop-target');
        document.querySelector('#status').textContent = 'add to ' + other.name;
        return;
      }
      if (other.parent !== item.parent || other.shelf !== item.shelf || band(other) !== band(item))
        return;
      const rect = hovered.getBoundingClientRect();
      target = { id: other.id, after: current.clientX > rect.left + rect.width / 2 };
      hovered[target.after ? 'after' : 'before'](slot);
    };
    const end = () => {
      if (ghost) {
        if (folder || crumb) {
          const parent = crumb ? null : folder;
          mutate(
            crumb
              ? 'moved ' + item.name + ' to ' + state.shelf
              : 'added ' + item.name + ' to ' + find(folder).name,
            () => {
              state.items = state.items.filter((row) => row.id !== item.id);
              state.items.push({ ...item, parent, pinned: false });
            },
            [item.id],
          );
        } else if (target) {
          mutate(
            'moved ' + item.name,
            () => {
              const next = state.items.filter((row) => row.id !== item.id);
              const index = next.findIndex((row) => row.id === target.id) + (target.after ? 1 : 0);
              next.splice(index, 0, item);
              state.items = next;
            },
            [item.id],
          );
        }
      }
      cleanup();
      if (dragged)
        setTimeout(() => {
          dragged = false;
        }, 0);
    };
    const cancel = () => {
      cleanup();
      dragged = false;
      update();
    };
    document.addEventListener('pointermove', move);
    document.addEventListener('pointerup', end);
    document.addEventListener('pointercancel', cancel);
  });
}
