import { $, state, boundary, announce } from './menus-model.js';
import { close } from './menus-position.js';
let timer;
function toast(message, undo) {
  clearTimeout(timer);
  const host = $('#menus-toast');
  host.replaceChildren(document.createTextNode(message));
  host.hidden = false;
  if (undo) {
    state.undo = undo;
    const button = document.createElement('button');
    button.textContent = 'undo';
    button.onclick = undoLatest;
    host.append(button);
  }
  timer = setTimeout(() => {
    host.hidden = true;
    state.undo = null;
  }, 6000);
  announce(message);
}
export function undoLatest() {
  if (!state.undo) return false;
  state.undo();
  state.undo = null;
  $('#menus-toast').hidden = true;
  clearTimeout(timer);
  announce('undone');
  return true;
}
function localChange(action) {
  const target = state.target;
  const previous = target.getAttribute('data-last-action');
  target.dataset.lastAction = action;
  const id = state.id,
    key = `brief.menus.${id}`,
    old = localStorage.getItem(key);
  localStorage.setItem(key, action);
  toast(action, () => {
    if (previous === null) target.removeAttribute('data-last-action');
    else target.dataset.lastAction = previous;
    if (old === null) localStorage.removeItem(key);
    else localStorage.setItem(key, old);
  });
}
export function confirmAction(action) {
  close();
  const dialog = $('#confirm');
  $('#confirm-title').textContent = `${action}?`;
  $('#confirm-copy').textContent =
    action === 'ungroup'
      ? 'its projects stay on the shelf'
      : action === 'drop project'
        ? 'its briefs stay'
        : action === 'detach'
          ? 'the file stays where it is'
          : $('.ph2 b', $('#menus-root'))?.textContent || '';
  $('#drop').replaceChildren(document.createTextNode(action));
  $('#drop').onclick = () => {
    dialog.close();
    localChange(action);
    state.target?.focus();
  };
  $('#keep').onclick = () => {
    dialog.close();
    state.target?.focus();
  };
  dialog.oncancel = () => state.target?.focus();
  dialog.showModal();
  $('#keep').focus();
}
export async function action(name, parent = null) {
  const title = $('.ph2 b', $('#menus-root'))?.textContent || '';
  if (/^(drop|delete|remove$|ungroup|detach|archive)/.test(name)) return confirmAction(name);
  if (parent) {
    boundary(parent, { choice: name });
    close();
    localChange(`${parent}: ${name}`);
    return;
  }
  if (/^copy/.test(name)) {
    if ([4, 12, 13, 15, 19].includes(state.id)) {
      boundary(name);
      close();
      return;
    }
    const value = /link/.test(name)
      ? `https://brief.app/brief/${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
      : name === 'copy the command'
        ? 'pnpm vitest run'
        : name === 'copy them' && state.selected.size
          ? [...state.selected]
              .map((node) => node.querySelector('.tx .t')?.textContent)
              .filter(Boolean)
              .join('\n')
          : name === 'copy the code'
            ? '// the guard ran this a second time, before the cookie was set\n- if (!session) await refreshSession()\n+ if (!session && !isCallback) await refreshSession()'
            : title;
    try {
      await navigator.clipboard.writeText(value);
      announce('copied');
    } catch {
      boundary('copy', { text: value });
    }
    close();
    return;
  }
  if (/^(unpin|hide its count|make it the first|clear it)$/.test(name)) {
    close();
    localChange(name);
    return;
  }
  if (/^(edit it|edit$|rename$)/.test(name)) {
    close();
    const target = state.target,
      old = target.cloneNode(true),
      input = document.createElement('input');
    input.className = 'menu-edit';
    input.value = title;
    input.setAttribute('aria-label', name);
    target.replaceChildren(input);
    input.focus();
    input.select();
    input.onkeydown = (event) => {
      if (event.key === 'Escape') {
        target.replaceChildren(...old.childNodes);
        target.focus();
      }
      if (event.key === 'Enter') {
        boundary(name, { value: input.value });
        target.replaceChildren(document.createTextNode(input.value));
        target.focus();
      }
    };
    return;
  }
  boundary(name);
  close();
}
