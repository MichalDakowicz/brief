import {
  state,
  find,
  html,
  icon,
  setStatus,
  openBrief,
  boundary,
  copy,
  confirmDrop,
  update,
} from './project-state.js';
export function initMenus() {
  const menu = document.querySelector('#project-menu');
  let ids = [],
    trigger,
    type;
  function close() {
    menu.hidden = true;
    if (trigger?.isConnected) trigger.focus();
    else document.querySelector('[data-row]')?.focus();
  }
  function place(anchor, event) {
    trigger = anchor;
    menu.hidden = false;
    const rect = anchor.getBoundingClientRect(),
      bounds = menu.getBoundingClientRect();
    menu.style.left =
      Math.max(8, Math.min(event?.clientX ?? rect.left, innerWidth - bounds.width - 8)) + 'px';
    menu.style.top =
      Math.max(8, Math.min(event?.clientY ?? rect.bottom, innerHeight - bounds.height - 8)) + 'px';
    menu.querySelector('button:not(:disabled)')?.focus();
  }
  function status(keys, anchor) {
    ids = keys;
    type = 'state';
    menu.innerHTML =
      `<div class="menu-head"><b>set state</b><span>${keys.length === 1 ? html(find(keys[0]).title) : keys.length + ' picked'} · s</span></div>` +
      [
        ['up next', 'circle', ''],
        ['on it', 'arcs', 'o'],
        ['done', 'check', 'd'],
        ['parked', 'pause', 'p'],
      ]
        .map(
          ([value, image, key]) =>
            `<button role="menuitemradio" aria-checked="${keys.length === 1 && find(keys[0]).status === value}" data-status="${value}">${icon(image, 16)}${value === 'on it' ? 'on it · you' : value}<span>${key}</span></button>`,
        )
        .join('') +
      '<div class="separator"></div><button disabled title="follows the agent">needs you · follows the agent</button><button disabled title="follows the agent">back · follows the agent</button>';
    place(anchor);
  }
  function context(id, anchor, event) {
    ids = [id];
    type = 'context';
    menu.innerHTML =
      `<div class="menu-head"><b>${html(find(id).title)}</b><span>brief · ${find(id).kind}</span></div>` +
      [
        ['open', 'open', 'enter'],
        ['open in a new tab', 'tab', 'ctrl click'],
        ['open beside', 'beside', 'ctrl enter'],
        ['send to agent', 'agent', ''],
        ['set state', 'state', 's'],
        ['copy', 'copy', 'ctrl c'],
        ['drop', 'drop', 'del'],
      ]
        .map(
          ([label, action, key]) =>
            `${action === 'drop' ? '<div class="separator"></div>' : ''}<button role="menuitem" data-action="${action}" class="${action === 'drop' ? 'danger' : ''}">${label}<span>${key}</span></button>`,
        )
        .join('');
    place(anchor, event);
  }
  function views(anchor) {
    type = 'views';
    menu.innerHTML =
      '<div class="menu-head"><b>view</b></div>' +
      ['state', 'kind', 'stream', 'board']
        .map(
          (value) =>
            `<button role="menuitemradio" aria-checked="${state.view === value}" data-view="${value}">${icon('v-' + value, 16)}${value}<span>${state.view === value ? '✓' : ''}</span></button>`,
        )
        .join('');
    place(anchor);
  }
  menu.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button || button.disabled) return;
    if (button.dataset.status) {
      const value = button.dataset.status;
      close();
      setStatus(ids, value);
      return;
    }
    if (button.dataset.view) {
      const value = button.dataset.view;
      close();
      if (value === 'board') boundary('board view', { project: 'brief' });
      else update({ view: value });
      return;
    }
    const action = button.dataset.action;
    if (action === 'state') return status(ids, trigger);
    close();
    if (['open', 'tab', 'beside'].includes(action))
      openBrief(ids[0], action === 'open' ? 'here' : action);
    if (action === 'agent') boundary('new chat tab', { ids });
    if (action === 'copy') copy(ids);
    if (action === 'drop') confirmDrop(ids, trigger);
  });
  menu.addEventListener('keydown', (event) => {
    const buttons = [...menu.querySelectorAll('button:not(:disabled)')],
      index = buttons.indexOf(document.activeElement);
    if (['ArrowUp', 'ArrowDown'].includes(event.key)) {
      event.preventDefault();
      buttons[
        (index + (event.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length
      ].focus();
    }
    if (event.key === 'Escape' || event.key === 'Tab') {
      event.preventDefault();
      close();
    }
    if (type === 'state' && ['o', 'd', 'p'].includes(event.key.toLowerCase())) {
      event.preventDefault();
      const value = { o: 'on it', d: 'done', p: 'parked' }[event.key.toLowerCase()];
      close();
      setStatus(ids, value);
    }
  });
  document.addEventListener('pointerdown', (event) => {
    if (!event.target.closest('#project-menu')) menu.hidden = true;
  });
  return { status, context, views };
}
