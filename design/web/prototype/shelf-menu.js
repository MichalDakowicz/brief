import {
  state,
  find,
  children,
  icon,
  escapeHtml,
  mutate,
  routeFolder,
  openProject,
  boundary,
  confirmDrop,
  shelves,
} from './shelf-state.js';
export function initMenu(edit, toggle) {
  const menu = document.querySelector('#project-menu');
  let current,
    trigger,
    submenu = false;
  function close() {
    menu.hidden = true;
    trigger?.isConnected && trigger.focus();
  }
  function show(id, anchor, event) {
    current = id;
    trigger = anchor;
    submenu = false;
    const item = find(id);
    const actions = item.folder
      ? [
          ['open here', 'here', 'space'],
          ['open as a page', 'page', 'enter'],
          ['open in a new tab', 'tab', 'ctrl click'],
          ['rename folder', 'edit', 'e'],
          ['add a project…', 'add', ''],
          ['take them all out', 'release', ''],
          ['drop folder', 'drop', 'del'],
        ]
      : [
          ['open', 'open', 'enter'],
          ['open in a new tab', 'tab', 'ctrl click'],
          ['open beside', 'beside', 'ctrl enter'],
          ['edit project…', 'edit', 'e'],
          ['move to a shelf', 'move', '›'],
          [item.pinned ? 'unpin' : 'pin', 'pin', ''],
          ['copy a prompt', 'copy', ''],
          ['drop project', 'drop', 'del'],
        ];
    menu.innerHTML =
      `<div class="menu-head"><b>${escapeHtml(item.name)}</b><span>${item.shelf} · ${item.folder ? 'folder · ' + children(id).length : item.briefs + ' briefs' + (item.pinned ? ' · pinned' : '')}</span></div>` +
      actions
        .map(
          ([label, action, key]) =>
            `${action === 'drop' ? '<div class="separator"></div>' : ''}<button role="menuitem" data-action="${action}" class="${action === 'drop' ? 'danger' : ''}">${label}<span>${key}</span></button>`,
        )
        .join('');
    menu.hidden = false;
    const rect = anchor.getBoundingClientRect(),
      bounds = menu.getBoundingClientRect();
    menu.style.left =
      Math.max(8, Math.min(event?.clientX ?? rect.left, innerWidth - bounds.width - 8)) + 'px';
    menu.style.top =
      Math.max(8, Math.min(event?.clientY ?? rect.bottom, innerHeight - bounds.height - 8)) + 'px';
    menu.querySelector('button').focus();
  }
  function moveMenu() {
    submenu = true;
    menu.innerHTML =
      '<button role="menuitem" data-action="back">← back</button><div class="separator"></div>' +
      shelves
        .filter((shelf) => shelf !== 'every shelf')
        .map(
          (shelf) =>
            `<button role="menuitemradio" aria-checked="${find(current).shelf === shelf}" data-shelf="${shelf}">${icon('proj', 16)}${shelf}<span>${find(current).shelf === shelf ? '✓' : ''}</span></button>`,
        )
        .join('');
    menu.querySelector('[aria-checked="true"]').focus();
  }
  menu.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.shelf) {
      const shelf = button.dataset.shelf;
      mutate(
        'moved ' + find(current).name + ' to ' + shelf,
        () => {
          find(current).shelf = shelf;
          find(current).parent = null;
        },
        [current],
      );
      return close();
    }
    const action = button.dataset.action,
      item = find(current);
    if (action === 'move') return moveMenu();
    if (action === 'back') return show(current, trigger);
    close();
    if (action === 'here') toggle(current);
    if (action === 'page') routeFolder(current);
    if (['open', 'tab', 'beside'].includes(action)) {
      if (item.folder) openProject(current, 'tab');
      else openProject(current, action === 'open' ? 'here' : action);
    }
    if (action === 'edit') edit(current);
    if (action === 'add') {
      routeFolder(current);
      edit(null);
    }
    if (action === 'pin')
      mutate(
        (item.pinned ? 'unpinned ' : 'pinned ') + item.name,
        () => {
          item.pinned = !item.pinned;
        },
        [current],
      );
    if (action === 'release')
      mutate('took projects out of ' + item.name, () => {
        state.items = state.items.map((row) =>
          row.parent === current ? { ...row, parent: null } : row,
        );
      });
    if (action === 'drop') confirmDrop(current, trigger);
    if (action === 'copy')
      navigator.clipboard
        .writeText([item.name, item.repo, item.path].filter(Boolean).join('\n'))
        .then(() => boundary('prompt copied', { id: current }));
  });
  menu.addEventListener('keydown', (event) => {
    const buttons = [...menu.querySelectorAll('button')],
      index = buttons.indexOf(document.activeElement);
    if (['ArrowUp', 'ArrowDown'].includes(event.key)) {
      event.preventDefault();
      buttons[
        (index + (event.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length
      ].focus();
    }
    if (event.key === 'ArrowRight' && document.activeElement.dataset.action === 'move') {
      event.preventDefault();
      moveMenu();
    }
    if (event.key === 'Escape' || event.key === 'ArrowLeft') {
      event.preventDefault();
      if (submenu) show(current, trigger);
      else close();
    }
    if (event.key === 'Tab') {
      event.preventDefault();
      close();
    }
  });
  document.addEventListener('pointerdown', (event) => {
    if (!event.target.closest('#project-menu')) menu.hidden = true;
  });
  return show;
}
