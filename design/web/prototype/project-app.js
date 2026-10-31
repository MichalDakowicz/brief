import { initBoard } from './project-board.js';
import { state, icon, update, subscribe, undo, boundary, announce } from './project-state.js';
import { initMenus } from './project-menu.js';
import { initRows } from './project-rows.js';
import { initProjectField } from './project-field.js';
import { initFigures } from './project-figures.js';
import { initProjectDrag } from './project-drag.js';
const symbols = document.createElement('div');
symbols.hidden = true;
symbols.innerHTML = await (await fetch('project-icons.svg')).text();
document.body.append(symbols);
try {
  document.body.dataset.motion = localStorage.getItem('brief.w001.motion') || 'system';
} catch {
  /* System preference. */
}
if (new URLSearchParams(location.search).get('view') === 'board') {
  state.view = 'board';
  state.figures = false;
}
const menus = initMenus();
initRows(menus);
initBoard(menus);
initProjectField();
initFigures();
initProjectDrag();
for (const [id, image, size] of [
  ['project-art', 'p-term', 26],
  ['toggle-figures', 'fig', 18],
  ['copy-project', 'copyi', 19],
  ['more-project', 'more', 22],
  ['live-icon', 'arcs', 13],
  ['project-filter', 'funnel', 16],
  ['finished-icon', 'check', 22],
])
  document.querySelector('#' + id).innerHTML = icon(image, size);
document.querySelector('#prompt-drop-icon').innerHTML = icon('dump', 16) + 'drop';
for (const [name, image] of [
  ['agent', 'chats'],
  ['state', 'v-state'],
  ['copy', 'copyi'],
  ['drop', 'bin'],
])
  document.querySelector(`[data-bulk="${name}"]`).innerHTML = icon(image, 18);
document.querySelector('#project-view').onclick = (event) => menus.views(event.currentTarget);
document.querySelector('#project-filter').onclick = () =>
  boundary('project filters', { project: 'brief' });
document.querySelector('#more-project').onclick = () =>
  boundary('project options', { project: 'brief' });
document.querySelector('#copy-project').onclick = () =>
  navigator.clipboard
    .writeText('brief\nMichalDakowicz/brief\n~/dev/brief')
    .then(() => announce('prompt copied'));
document.querySelector('#project-live').onclick = () =>
  boundary('open active chat', { agent: 'claude' });
document.querySelector('#project-finished').onclick = () =>
  boundary('finished project briefs', { project: 'brief' });
document.querySelector('#project-undo').onclick = undo;
subscribe(() => {
  document.querySelector('#project-view').innerHTML =
    icon('v-' + state.view, 16) + state.view + icon('chevd', 14);
});
update();
document.addEventListener('keydown', (event) => {
  if (
    (event.ctrlKey || event.metaKey) &&
    event.key.toLowerCase() === 'z' &&
    !event.target.closest('input,textarea,[contenteditable]') &&
    !document.querySelector('dialog[open]')
  ) {
    if (undo()) event.preventDefault();
  }
});
document.querySelector('#project-drop').addEventListener('keydown', (event) => {
  if (event.key === 'Tab') {
    event.preventDefault();
    document
      .querySelector(
        document.activeElement.id === 'project-keep' ? '#project-confirm-drop' : '#project-keep',
      )
      .focus();
  }
});

document.querySelector('#project-drop-button').innerHTML = icon('dump', 18) + 'drop';
document.querySelector('#project-finished .fo').innerHTML = icon('chev', 15);

for (const [id, image] of [
  ['board-project-art', 'p-term'],
  ['board-figures', 'fig'],
  ['board-copy', 'copyi'],
  ['board-more', 'more'],
])
  document.querySelector('#' + id).innerHTML = icon(image, 18);
document.querySelector('#board-view-picker').innerHTML =
  icon('v-board', 16) + 'board' + icon('chevd', 14);
