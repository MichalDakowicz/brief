import { $, $$, state, label, boundary } from './menus-model.js';
import { open, submenu, hasSub } from './menus-component.js';
import { close, closeSub, focusRow } from './menus-position.js';
import { action, undoLatest } from './menus-effects.js';
function activate(row) {
  if (!row || row.getAttribute('aria-disabled') === 'true') return;
  if (hasSub(row)) {
    if (submenu(row) !== false) return;
    boundary(row.dataset.label);
    close();
    return;
  }
  action(row.dataset.label, row.closest('#menus-sub') ? state.subRow?.dataset.label : null);
}
export function wire() {
  document.addEventListener('contextmenu', (event) => {
    if (event.target.closest('textarea,input,[contenteditable="true"]')) return;
    const target = event.target.closest('[data-menu]');
    if (!target) return;
    event.preventDefault();
    if (!state.selected.has(target)) clearPicked();
    open(state.selected.size > 1 ? 20 : target.dataset.menu, target, { x: event.clientX, y: event.clientY });
  });
  document.addEventListener(
    'pointerdown',
    (event) => {
      if (!$('#menus-root').hidden && !event.target.closest('#menus-root,#menus-sub')) {
        close();
        event.preventDefault();
        event.stopPropagation();
      }
    },
    true,
  );
  document.addEventListener('click', (event) => {
    const row = event.target.closest('.pi2');
    if (row) return activate(row);
    const more = event.target.closest('.menus-more');
    if (more) {
      const target = more.closest('[data-menu]');
      return open(state.selected.size > 1 && state.selected.has(target) ? 20 : target.dataset.menu, target);
    }
    const target = event.target.closest('[data-menu]');
    if (target && (event.ctrlKey || event.metaKey || event.shiftKey)) {
      if (event.shiftKey) {
        const rows = $$('#menus-stage .br[data-menu]');
        const start = Math.max(0, rows.indexOf(state.selectionAnchor || target)),
          end = rows.indexOf(target);
        clearPicked();
        rows.slice(Math.min(start, end), Math.max(start, end) + 1).forEach((node) => {
          state.selected.add(node);
          node.classList.add('sel');
        });
      } else {
        if (state.selected.has(target)) {
          state.selected.delete(target);
          target.classList.remove('sel');
        } else {
          state.selected.add(target);
          target.classList.add('sel');
        }
        state.selectionAnchor = target;
      }
      refreshPicked();
    }
  });
  for (const host of [$('#menus-root'), $('#menus-sub')])
    host.addEventListener('pointermove', (event) => {
      const row = event.target.closest('.pi2');
      if (row && document.activeElement !== row) focusRow(row);
    });
  document.addEventListener('keydown', (event) => {
    if (event.target.closest('input,textarea,[contenteditable="true"]')) return;
    if ($('#confirm').open) return;
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z' && undoLatest()) {
      event.preventDefault();
      return;
    }
    const target = event.target.closest('[data-menu]');
    if (target && (event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10'))) {
      event.preventDefault();
      return open(state.selected.size > 1 && state.selected.has(target) ? 20 : target.dataset.menu, target);
    }
    const row = event.target.closest('.pi2'),
      menu = row?.parentElement;
    if (event.key === 'Escape') {
      event.preventDefault();
      return $('#menus-sub').hidden ? close() : closeSub();
    }
    if (row) {
      const items = $$('.pi2', menu),
        i = items.indexOf(row);
      if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
        event.preventDefault();
        focusRow(
          items[
            event.key === 'Home'
              ? 0
              : event.key === 'End'
                ? items.length - 1
                : (i + (event.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length
          ],
        );
        return;
      }
      if (event.key === 'ArrowRight' && hasSub(row)) {
        event.preventDefault();
        return submenu(row);
      }
      if (event.key === 'ArrowLeft' && !$('#menus-sub').hidden) {
        event.preventDefault();
        return closeSub();
      }
      if (['Enter', ' '].includes(event.key)) {
        event.preventDefault();
        return activate(row);
      }
      if (event.key === 'Tab') {
        event.preventDefault();
        return close();
      }
      if (event.key.length === 1 && !event.ctrlKey && !event.metaKey) {
        const match = items
          .slice(i + 1)
          .concat(items.slice(0, i + 1))
          .find((item) => label(item).toLowerCase().startsWith(event.key.toLowerCase()));
        if (match) {
          event.preventDefault();
          focusRow(match);
        }
        return;
      }
    }
    if (target) {
      if (event.key === 'x') {
        event.preventDefault();
        if (state.selected.has(target)) {
          state.selected.delete(target);
          target.classList.remove('sel');
        } else {
          state.selected.add(target);
          target.classList.add('sel');
        }
        refreshPicked();
        return;
      }
      if (['Tab', 'Shift', 'Control', 'Alt', 'Meta'].includes(event.key)) return;
      const source = $('#menus-root');
      // Source keys dispatch the same action even before the menu is opened.
      open(target.dataset.menu, target);
      const key = event.key.toLowerCase(),
        chord = [
          event.ctrlKey ? 'ctrl' : '',
          event.shiftKey ? 'shift' : '',
          event.altKey ? 'alt' : '',
          key === 'delete' ? 'del' : key,
        ]
          .filter(Boolean)
          .join(' ');
      const match = $$('.pi2', source).find(
        (item) => $('.kbd', item)?.textContent.trim().toLowerCase() === chord,
      );
      if (match) {
        event.preventDefault();
        activate(match);
      } else close();
    }
  });
  window.addEventListener('resize', () => close(false));
}
function clearPicked() {
  state.selected.forEach((node) => node.classList.remove('sel'));
  state.selected.clear();
  refreshPicked();
}
function refreshPicked() {
  const bar = $('.hbar2');
  if (!bar) return;
  bar.hidden = !state.selected.size;
  const count = $('.cnt', bar);
  [...count.childNodes]
    .filter((node) => node.nodeType === Node.TEXT_NODE)
    .forEach((node) => (node.textContent = String(state.selected.size)));
}
