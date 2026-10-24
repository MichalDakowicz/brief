import { state, icon, update, stepShelf, routeFolder, undo, boundary } from './shelf-state.js';
import { initGrid } from './shelf-grid.js';
import { initMenu } from './shelf-menu.js';
import { initDialog } from './shelf-dialog.js';
import { initDrag } from './shelf-drag.js';
const symbols = document.createElement('div');
symbols.hidden = true;
symbols.innerHTML = await (await fetch('shelf-icons.svg')).text();
document.body.append(symbols);
try {
  document.body.dataset.motion = localStorage.getItem('brief.w001.motion') || 'system';
} catch {
  /* System motion. */
}
const requestedFolder = new URLSearchParams(location.search).get('folder');
if (requestedFolder && state.items.some((item) => item.id === requestedFolder && item.folder)) {
  state.shelf = 'apps';
  state.folder = null;
  state.expanded = [requestedFolder];
}
const edit = initDialog();
let grid;
const menu = initMenu(edit, (id) => grid.toggle(id));
grid = initGrid(edit, menu);
initDrag();
document.querySelector('#new-project').innerHTML = icon('newproj', 18);
document.querySelector('#new-project').onclick = () => edit(null);
document.querySelector('#shelf-search').innerHTML = icon('search', 19);
document.querySelector('#shelf-search').onclick = () =>
  boundary('search projects', { shelf: state.shelf, folder: state.folder });
document.querySelector('#folder-options').innerHTML = icon('more', 18);
document.querySelector('#folder-options').onclick = (event) =>
  menu(state.folder, event.currentTarget);
document.querySelector('#empty-icon').innerHTML = icon('proj', 34);
document.querySelector('#undo-shelf').onclick = undo;
const picker = document.querySelector('#shelf-picker'),
  heading = document.querySelector('#shelf-heading');
function pickShelf() {
  if (state.folder) return routeFolder(null);
  const values = ['every shelf', 'apps', 'minecraft mods', 'school'];
  picker.innerHTML =
    '<div class="menu-head"><b>shelves</b></div>' +
    values
      .map(
        (name, index) =>
          `${index === 1 ? '<div class="separator"></div>' : ''}<button role="menuitemradio" aria-checked="${state.shelf === name}" data-pick="${name}">${icon('proj', 16)}${name}<span>${[44, 24, 11, 0][index]}</span></button>`,
      )
      .join('');
  picker.hidden = !picker.hidden;
  const rect = heading.getBoundingClientRect();
  picker.style.left = rect.left + 'px';
  picker.style.top = rect.bottom + 10 + 'px';
  if (!picker.hidden) picker.querySelector('[aria-checked="true"]').focus();
}
heading.onclick = pickShelf;
picker.addEventListener('click', (event) => {
  const button = event.target.closest('[data-pick]');
  if (button) {
    update({ shelf: button.dataset.pick, folder: null, expanded: [], fresh: [] });
    picker.hidden = true;
    heading.focus();
  }
});
picker.addEventListener('keydown', (event) => {
  const buttons = [...picker.querySelectorAll('button')],
    index = buttons.indexOf(document.activeElement);
  if (['ArrowUp', 'ArrowDown'].includes(event.key)) {
    event.preventDefault();
    buttons[
      (index + (event.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length
    ].focus();
  }
  if (event.key === 'Escape') {
    picker.hidden = true;
    heading.focus();
  }
});
document.addEventListener('pointerdown', (event) => {
  if (!event.target.closest('#shelf-picker,#shelf-heading')) picker.hidden = true;
});
document.addEventListener('keydown', (event) => {
  if (document.querySelector('dialog[open]') || event.target.closest('input,textarea,select'))
    return;
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') {
    if (undo()) event.preventDefault();
  }
  if (['[', ']'].includes(event.key) && !event.target.closest('#shelf-grid')) {
    event.preventDefault();
    stepShelf(event.key === ']' ? 1 : -1);
  }
  if (event.key === '/') {
    event.preventDefault();
    boundary('search projects', { shelf: state.shelf });
  }
});
document.querySelectorAll('dialog').forEach((dialog) =>
  dialog.addEventListener('keydown', (event) => {
    if (event.key !== 'Tab') return;
    const buttons = [...dialog.querySelectorAll('button,input,select,[tabindex="0"]')].filter(
      (node) => !node.disabled && !node.hidden && node.getClientRects().length,
    );
    const first = buttons[0],
      last = buttons.at(-1);
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }),
);
window.addEventListener('hashchange', () => {
  const match = location.hash.match(/^#\/projects\/([^/]+)(?:\/([^/]+))?/);
  if (match)
    update({
      shelf: decodeURIComponent(match[1]),
      folder: match[2] ? decodeURIComponent(match[2]) : null,
      expanded: [],
    });
});
