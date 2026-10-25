import { $, $$, state, fragment, label, icon } from './menus-model.js';
import { close, closeSub, place, focusRow } from './menus-position.js';
export function prepare(menu) {
  menu.setAttribute('role', 'menu');
  menu.setAttribute(
    'aria-label',
    $('.ph2', menu)?.textContent.trim() || state.subRow?.dataset.label || 'Choices',
  );
  $$('.pi2', menu).forEach((row) => {
    row.dataset.label = label(row);
    row.setAttribute('role', 'menuitem');
    row.tabIndex = -1;
    row.classList.remove('on', 'lit');
    if (row.classList.contains('off')) {
      row.setAttribute('aria-disabled', 'true');
      row.setAttribute('aria-label', `${label(row)} · ${$('.r', row)?.textContent}`);
    }
    if ($('.r use[href="#i-chev"]', row)) {
      row.setAttribute('aria-haspopup', 'menu');
      row.setAttribute('aria-expanded', 'false');
    }
  });
  $$('.sp2', menu).forEach((node) => node.setAttribute('role', 'separator'));
}
export function open(id, target, point = null) {
  close(false);
  state.id = Number(id);
  state.target = target;
  const host = $('#menus-root');
  host.replaceChildren(fragment(Number(id) === 1 && state.place === 'keyboard' ? 'inbox' : `item-${id}-0`));
  host.hidden = false;
  const menu = $('.popw', host);
  if (target.matches('.br') && Number(id) !== 20)
    $('.ph2 b', menu).textContent = $('.tx .t', target).textContent;
  if (target.matches('.br') && Number(id) !== 20 && $('.tx .m', target))
    $('.ph2 span', menu).textContent = $('.tx .m', target).textContent;
  if (Number(id) === 20 && state.selected.size > 1) {
    $('.ph2 b', menu).textContent = `${state.selected.size} briefs`;
    const drop = $$('.pi2', menu).find((row) => label(row).startsWith('drop '));
    if (drop)
      [...drop.childNodes]
        .filter((node) => node.nodeType === Node.TEXT_NODE)
        .forEach((node) => (node.textContent = `drop ${state.selected.size}`));
  }
  prepare(menu);
  const rect = target.getBoundingClientRect();
  place(menu, point?.x ?? rect.left, point?.y ?? rect.bottom + 6);
  target.classList.add('menu-ring');
  target.setAttribute('aria-expanded', 'true');
  focusRow($('.pi2:not(.off)', menu));
}
const choices = {
  'set kind': ['glitch', 'removal', 'idea', 'question', 'research', 'copy', 'design'],
  'move to a project': ['brief', 'solar', 'radar', 'lidar'],
  'file it': ['brief', 'solar', 'radar', 'lidar'],
  'move to a shelf': ['apps', 'minecraft mods', 'school'],
  'add a project': ['brief', 'solar', 'radar', 'lidar'],
  'take one out': ['radar', 'lidar', 'sonar', 'pulsar'],
  'its worktree': ['keep', 'review the merge', 'remove'],
};
export function submenu(row) {
  if (row.getAttribute('aria-disabled') === 'true') return;
  closeSub(false);
  state.subRow = row;
  row.classList.add('lit');
  row.setAttribute('aria-expanded', 'true');
  const name = row.dataset.label,
    host = $('#menus-sub');
  const supplied = (name === 'set state' && state.id === 0) || (name === 'edit from here' && state.id === 14);
  if (supplied) host.replaceChildren(fragment(`item-${state.id}-1`));
  else if (name === 'set state') host.replaceChildren(fragment('item-0-1'));
  else {
    const menu = document.createElement('div');
    menu.className = 'popw';
    menu.style.width = '230px';
    for (const value of choices[name] || []) {
      const item = document.createElement('div');
      item.className = 'pi2';
      item.append(icon(name === 'set kind' ? `k-${value}` : 'proj'), document.createTextNode(value));
      menu.append(item);
    }
    if (!menu.children.length) {
      closeSub(false);
      return false;
    }
    host.replaceChildren(menu);
  }
  host.hidden = false;
  const menu = $('.popw', host);
  prepare(menu);
  const rect = row.getBoundingClientRect();
  place(menu, rect.right - 6, rect.top, rect);
  focusRow($('.pi2:not(.off)', menu));
  return true;
}
export function hasSub(row) {
  return row.hasAttribute('aria-haspopup') || row.dataset.label === 'edit from here';
}
