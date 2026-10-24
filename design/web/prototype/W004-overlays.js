import { rows, state, list, bar, pick, render, emit } from './W004-core.js';
import { openMenu, closeMenus } from './W004-menus.js';
import { openAnswer, openConfirm } from './W004-dialogs.js';
import { undoLatest } from './W004-toasts.js';
list.addEventListener('click', (event) => {
  const row = event.target.closest('[data-row]');
  if (!row) return;
  state.context = row.dataset.row;
  if (event.target.closest('.more'))
    openMenu('context', event.target.closest('.more'), null, [state.context]);
  else if (event.ctrlKey || event.metaKey || event.shiftKey) pick(state.context, event);
  else if (state.context === 'auth') openAnswer(event.target.closest('button'));
  else emit('open', { id: state.context });
});
list.addEventListener('contextmenu', (event) => {
  const row = event.target.closest('[data-row]');
  if (!row) return;
  event.preventDefault();
  state.context = row.dataset.row;
  openMenu('context', row.querySelector('.entry-main'), { x: event.clientX, y: event.clientY }, [
    state.context,
  ]);
});
list.addEventListener('keydown', (event) => {
  const row = event.target.closest('[data-row]');
  if (!row) return;
  if (event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10')) {
    event.preventDefault();
    state.context = row.dataset.row;
    openMenu('context', row.querySelector('.entry-main'), null, [state.context]);
  }
});
document
  .querySelector('#view')
  .addEventListener('click', (event) => openMenu('view', event.currentTarget));
document
  .querySelector('#shelf')
  .addEventListener('click', (event) => openMenu('shelves', event.currentTarget));
bar.addEventListener('click', (event) => {
  const button = event.target.closest('[data-bulk]');
  if (!button) return;
  const ids = [...state.selected],
    action = button.dataset.bulk;
  if (action === 'clear') {
    state.selected.clear();
    render();
  } else if (action === 'move') openMenu('move', button, null, ids);
  else if (action === 'drop') {
    openConfirm(ids, button);
  } else emit(action, { ids });
});
document.addEventListener('keydown', (event) => {
  if (event.target.closest('input, textarea') || document.querySelector('dialog[open]')) return;
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z' && undoLatest())
    event.preventDefault();
  if (event.key === 'Escape') {
    closeMenus();
    state.selected.clear();
    render();
  }
});
render();
