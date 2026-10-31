import { state, change, icon, escapeHtml, boundary, confirmDrop, toast } from './capture-state.js';
export function initHistoryMenu(list, open, copy) {
  const menu = document.querySelector('#history-menu');
  let contextId, submenu;
  function showMenu(id, trigger, event) {
    contextId = id;
    submenu = null;
    const entry = state.entries.find((entry) => entry.id === id);
    const actions = [
      ['open', 'dump', 'open', 'enter'],
      ['open in a new tab', 'proj', 'tab', 'ctrl click'],
      ['open beside', 'v-board', 'beside', 'ctrl enter'],
      ['send to agent', 'desk', 'agent', ''],
      ['move to a project', 'proj', 'move', '›'],
      ['set kind', 'k-' + entry.kind, 'kind', '›'],
      ['copy', 'copyi', 'copy', 'ctrl c'],
      ['copy a link', 'link', 'link', ''],
      ['drop', 'bin', 'drop', 'del'],
    ];
    menu.innerHTML =
      `<div class="menu-head"><b>${escapeHtml(entry.title)}</b><span>${escapeHtml(entry.project)} · ${entry.time} · ${entry.kind}</span></div>` +
      actions
        .map(
          ([label, image, action, key]) =>
            `${action === 'drop' ? '<div class="separator"></div>' : ''}<button role="menuitem" data-menu="${action}"${action === 'drop' ? ' class="danger"' : ''}>${icon(image, 16)}${label}<span>${key}</span></button>`,
        )
        .join('');
    menu.hidden = false;
    const rect = trigger.getBoundingClientRect(),
      bounds = menu.getBoundingClientRect();
    menu.style.left =
      Math.max(8, Math.min(event?.clientX ?? rect.left, innerWidth - bounds.width - 8)) + 'px';
    menu.style.top =
      Math.max(8, Math.min(event?.clientY ?? rect.bottom, innerHeight - bounds.height - 8)) + 'px';
    menu.querySelector('button').focus();
  }
  function showSubmenu(type) {
    submenu = type;
    const entry = state.entries.find((item) => item.id === contextId);
    const values =
      type === 'move'
        ? [
            'to brief',
            'brief',
            'solar',
            'radar',
            'lidar',
            'create',
            'voxel fix',
            'worldgen',
            'shaders',
          ]
        : ['glitch', 'removal', 'idea', 'question', 'research', 'copy', 'design'];
    const current = type === 'move' ? entry.project : entry.kind;
    menu.innerHTML =
      '<button role="menuitem" data-menu="back">← back</button><div class="separator"></div>' +
      values
        .map(
          (value) =>
            '<button role="menuitemradio" aria-checked="' +
            (value === current) +
            '" data-menu="pick:' +
            value +
            '">' +
            (type === 'kind' ? icon('k-' + value, 16) : icon('proj', 16)) +
            value +
            '<span>' +
            (value === current ? '✓' : '') +
            '</span></button>',
        )
        .join('');
    menu.querySelector('[aria-checked="true"]')?.focus();
    if (!menu.contains(document.activeElement)) menu.querySelector('button').focus();
  }
  menu.addEventListener('click', (event) => {
    const action = event.target.closest('[data-menu]')?.dataset.menu;
    if (!action) return;
    if (action === 'move' || action === 'kind') {
      showSubmenu(action);
      return;
    }
    if (action === 'back') {
      showMenu(contextId, list.querySelector('[data-entry="' + contextId + '"]'));
      return;
    }
    if (action.startsWith('pick:')) {
      const value = action.slice(5),
        before = state.entries;
      change({
        entries: state.entries.map((entry) =>
          entry.id === contextId
            ? { ...entry, [submenu === 'move' ? 'project' : 'kind']: value }
            : entry,
        ),
      });
      toast(submenu === 'move' ? 'moved to ' + value : 'kind set to ' + value, () =>
        change({ entries: before }),
      );
      menu.hidden = true;
      list.querySelector('[data-entry="' + contextId + '"]')?.focus();
      return;
    }
    menu.hidden = true;
    const row = list.querySelector(`[data-entry="${contextId}"]`);
    row?.focus();
    if (action === 'open' || action === 'tab' || action === 'beside')
      open(contextId, action === 'open' ? 'here' : action);
    else if (action === 'drop') confirmDrop([contextId], row);
    else if (action === 'copy') copy([contextId]);
    else if (action === 'link')
      navigator.clipboard
        .writeText(location.origin + location.pathname + '#brief=' + encodeURIComponent(contextId))
        .then(() => boundary('link copied'));
    else boundary(action, { id: contextId });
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
    if (
      event.key === 'ArrowRight' &&
      ['move', 'kind'].includes(document.activeElement.dataset.menu)
    ) {
      event.preventDefault();
      showSubmenu(document.activeElement.dataset.menu);
    }
    if ((event.key === 'ArrowLeft' || event.key === 'Escape') && submenu) {
      event.preventDefault();
      showMenu(contextId, list.querySelector('[data-entry="' + contextId + '"]'));
      return;
    }
    if (event.key === 'Escape') {
      menu.hidden = true;
      list.querySelector(`[data-entry="${contextId}"]`)?.focus();
    }
  });
  document.addEventListener('pointerdown', (event) => {
    if (!event.target.closest('#history-menu')) menu.hidden = true;
  });
  return showMenu;
}
