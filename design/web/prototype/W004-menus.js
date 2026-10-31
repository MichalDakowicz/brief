import { rows, state, icon, emit, render } from './W004-core.js';
import { moveRows } from './W004-toasts.js';
import { openConfirm } from './W004-dialogs.js';
const menu = document.querySelector('#menu');
const sub = document.querySelector('#submenu');
let opener;
let targets = [];
let mode;
let typed = '';
let typingTimer;
const item = (label, image, action, key = '', extra = '') =>
  `<button role="menuitem" data-action="${action}" ${extra}>${icon(image)}<span>${label}</span><span class="right">${key}</span></button>`;
const separator = '<div class="separator" role="separator"></div>';
function place(element, x, y) {
  element.hidden = false;
  const box = element.getBoundingClientRect();
  element.style.left = `${Math.max(8, Math.min(x, innerWidth - box.width - 8))}px`;
  element.style.top = `${Math.max(8, Math.min(y, innerHeight - box.height - 8))}px`;
}
export function closeMenus(restore = true) {
  menu.hidden = true;
  sub.hidden = true;
  document
    .querySelectorAll('[aria-expanded="true"]')
    .forEach((element) => element.setAttribute('aria-expanded', 'false'));
  if (restore && opener?.isConnected) opener.focus();
}
export function openMenu(type, trigger, point, ids) {
  closeMenus(false);
  opener = trigger;
  mode = type;
  targets = ids || [state.context];
  trigger?.setAttribute('aria-expanded', 'true');
  if (type === 'context') {
    const row = rows.find((candidate) => candidate.id === targets[0]);
    menu.innerHTML =
      `<div class="menu-head"><b>${row.title}</b><span>${row.project} · ${row.state} · claude</span></div>` +
      item('open', 'dump', 'open', '<kbd>enter</kbd>') +
      item('open beside', 'v-board', 'beside', '<kbd>ctrl enter</kbd>') +
      item('send to agent', 'desk', 'agent', '<kbd>ctrl ⏎</kbd>') +
      item(
        'move to a project',
        'move',
        'move',
        icon('chev', 12),
        'aria-haspopup="menu" aria-expanded="false"',
      ) +
      item(
        'set kind',
        'k-glitch',
        'kind',
        icon('chev', 12),
        'aria-haspopup="menu" aria-expanded="false"',
      ) +
      item('copy a link', 'copyi', 'copy', '<kbd>ctrl shift c</kbd>') +
      separator +
      item('drop', 'bin', 'drop', '<kbd>del</kbd>', 'class="danger-text"');
  } else if (type === 'view') {
    menu.innerHTML =
      ['state', 'kind', 'days', 'board']
        .map((name) =>
          item(name, `v-${name}`, `view:${name}`, name === state.view ? icon('check', 12) : ''),
        )
        .join('') +
      separator +
      item('filters…', 'funnel', 'filters', '<kbd>f</kbd>');
  } else if (type === 'shelves') {
    menu.innerHTML =
      '<div class="menu-head"><b>shelves</b><span>pick one · the pencil renames or deletes</span></div>' +
      [
        ['every shelf', 44],
        ['apps', 24],
        ['minecraft mods', 11],
        ['school', 0],
      ]
        .map(
          ([name, count], index) =>
            `<div class="shelf-row">${item(name, 'proj', `shelf:${name}`, String(count), name === state.shelf ? 'class="current"' : '')}${index ? `<button role="menuitem" class="pencil" data-action="rename:${name}" aria-label="Edit shelf: ${name}">${icon('pencil', 14)}</button>` : ''}</div>${index === 0 ? separator : ''}`,
        )
        .join('') +
      separator +
      item('new shelf', 'plus', 'new-shelf');
  } else {
    menu.innerHTML =
      ['brief', 'solar', 'mathcoach'].map((name) => item(name, 'proj', `move:${name}`)).join('') +
      separator +
      item('new project…', 'plus', 'new-project');
  }
  menu.setAttribute('aria-label', type === 'context' ? 'Brief actions' : type);
  const box = trigger?.getBoundingClientRect();
  place(menu, point?.x ?? box.left, point?.y ?? box.bottom + 6);
  const initialItem = type === 'shelves' ? menu.querySelector('.current') : menu.querySelector('[role="menuitem"]');
  initialItem?.focus();
}
function openSub(button) {
  const kind = button.dataset.action === 'kind';
  sub.innerHTML =
    (kind
      ? ['glitch', 'idea', 'removal', 'question', 'research', 'copy'].map((name) =>
          item(name, `k-${name}`, `kind:${name}`),
        )
      : ['brief', 'solar', 'mathcoach'].map((name) => item(name, 'proj', `move:${name}`))
    ).join('') + (!kind ? separator + item('new project…', 'plus', 'new-project') : '');
  sub.setAttribute('aria-label', kind ? 'Set kind' : 'Move to a project');
  menu
    .querySelectorAll('[aria-haspopup]')
    .forEach((element) => element.setAttribute('aria-expanded', String(element === button)));
  const box = menu.getBoundingClientRect(),
    anchor = button.getBoundingClientRect();
  place(sub, box.right + 4, anchor.top);
  if (sub.getBoundingClientRect().left < box.right)
    sub.style.left = `${Math.max(8, box.left - sub.offsetWidth - 4)}px`;
  sub.querySelector('button').focus();
}
function activate(button) {
  const action = button.dataset.action;
  if (['move', 'kind'].includes(action)) {
    openSub(button);
    return;
  }
  const trigger = opener;
  closeMenus();
  if (action.startsWith('move:')) moveRows(targets, action.slice(5));
  else if (action.startsWith('kind:')) {
    targets.forEach((id) => (rows.find((row) => row.id === id).kind = action.slice(5)));
    render();
  } else if (action.startsWith('view:')) {
    state.view = action.slice(5);
    document.querySelector('#view').innerHTML = icon('v-' + state.view) + '<span>' + state.view + '</span>';
  } else if (action.startsWith('shelf:')) {
    state.shelf = action.slice(6);
    const chip = document.querySelector('#shelf');
    chip.innerHTML = icon('proj');
    chip.append(document.createTextNode(state.shelf + ' '));
    const count = document.createElement('span');
    count.className = 'mono';
    count.textContent = { 'every shelf': 44, apps: 24, 'minecraft mods': 11, school: 0 }[
      state.shelf
    ];
    chip.append(count);
    emit('shelf', { shelf: state.shelf });
  } else if (action === 'drop') openConfirm(targets[0], trigger);
  else
    emit(action, {
      ids: targets,
      shelf: action.startsWith('rename:') ? action.slice(7) : undefined,
    });
}
for (const element of [menu, sub]) {
  element.addEventListener('click', (event) => {
    const button = event.target.closest('[data-action]');
    if (button) activate(button);
  });
  element.addEventListener('keydown', (event) => {
    const buttons = [...element.querySelectorAll('[role="menuitem"]')];
    const index = buttons.indexOf(document.activeElement);
    if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
      event.preventDefault();
      buttons[
        event.key === 'Home'
          ? 0
          : event.key === 'End'
            ? buttons.length - 1
            : (index + (event.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length
      ].focus();
    } else if (event.key === 'ArrowRight' && document.activeElement.hasAttribute('aria-haspopup')) {
      event.preventDefault();
      openSub(document.activeElement);
    } else if (event.key === 'Escape' || (event.key === 'ArrowLeft' && element === sub)) {
      event.preventDefault();
      event.stopPropagation();
      if (!sub.hidden) {
        sub.hidden = true;
        const parent = menu.querySelector('[aria-expanded="true"]');
        parent?.setAttribute('aria-expanded', 'false');
        parent?.focus();
      } else closeMenus();
    } else if (event.key === 'Tab') {
      event.preventDefault();
      closeMenus();
    } else if (event.key === 'Enter' && event.ctrlKey && mode === 'context') {
      event.preventDefault();
      closeMenus();
      emit('beside', { ids: targets });
    } else if (event.key === 'Delete' && mode === 'context') {
      event.preventDefault();
      const trigger = opener;
      closeMenus();
      openConfirm(targets[0], trigger);
    } else if (event.key.length === 1 && !event.ctrlKey && !event.metaKey) {
      typed += event.key.toLowerCase();
      clearTimeout(typingTimer);
      typingTimer = setTimeout(() => (typed = ''), 600);
      buttons
        .find((button) => button.querySelector('span')?.textContent.toLowerCase().startsWith(typed))
        ?.focus();
    }
  });
}
document.addEventListener('pointerdown', (event) => {
  if (
    !menu.hidden &&
    !event.target.closest('.menu') &&
    !event.target.closest('#view, #shelf, .more, .bulk')
  )
    closeMenus(false);
});
window.addEventListener('resize', () => closeMenus(false));

document.querySelector('#view').innerHTML = icon('v-' + state.view) + '<span>' + state.view + '</span>';
document.querySelector('#shelf').insertAdjacentHTML('afterbegin', icon('proj'));
