import { $, $$, state } from './menus-model.js';
export function place(menu, x, y, side = null) {
  menu.style.visibility = 'hidden';
  const box = menu.getBoundingClientRect();
  if (side) {
    x = side.right - 6;
    if (x + box.width > innerWidth - 8) x = side.left - box.width + 6;
  } else if (x + box.width > innerWidth - 8) x -= box.width;
  if (y + box.height > innerHeight - 8) y -= box.height;
  menu.style.left = `${Math.max(8, Math.min(x, innerWidth - box.width - 8))}px`;
  menu.style.top = `${Math.max(8, Math.min(y, innerHeight - box.height - 8))}px`;
  menu.style.visibility = '';
}
export function closeSub(restore = true) {
  $('#menus-sub').hidden = true;
  if (state.subRow) {
    state.subRow.setAttribute('aria-expanded', 'false');
    state.subRow.classList.remove('lit');
    if (restore) state.subRow.focus();
  }
  state.subRow = null;
}
export function close(restore = true) {
  closeSub(false);
  $('#menus-root').hidden = true;
  $$('.menu-ring').forEach((node) => node.classList.remove('menu-ring'));
  state.target?.setAttribute('aria-expanded', 'false');
  if (restore && state.target?.isConnected) state.target.focus();
}
export function focusRow(row) {
  if (!row) return;
  $$('.pi2', row.parentElement).forEach((item) => item.classList.toggle('on', item === row));
  row.focus();
  row.scrollIntoView({ block: 'nearest' });
}
