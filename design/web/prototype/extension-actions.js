import { $, $$, state, fragment, save, draft, button, announce, boundary } from './extension-model.js';
import { createRecord, undoRecord, reconnect } from './extension-store.js';
import { render, updateChoices } from './extension-view.js';
let timer,
  remaining = 4000,
  started,
  opener;
export function close() {
  clearTimeout(timer);
  save();
  state.open = false;
  $('#extension-popup').hidden = true;
  opener?.focus();
}
export function open(type = state.type) {
  clearTimeout(timer);
  $('#extension-menu').hidden = true;
  opener = document.activeElement;
  state.type = type;
  state.open = true;
  state.dropped = null;
  save();
  render();
}
function drop() {
  if (!state.signed || state.dropped) return;
  if (!state.text.trim() && !state.link && state.type === 'page') return $('#extension-editor').focus();
  state.dropped = createRecord();
  state.text = '';
  state.kind = null;
  state.type = 'page';
  state.link = true;
  save();
  render();
  remaining = 4000;
  resume();
  announce(state.offline ? 'waiting for connection' : 'dropped');
}
function pause() {
  if (!timer) return;
  clearTimeout(timer);
  timer = null;
  remaining = Math.max(0, remaining - (performance.now() - started));
  $('.xpw11')?.classList.add('paused');
}
function resume() {
  clearTimeout(timer);
  started = performance.now();
  $('.xpw11')?.classList.remove('paused');
  timer = setTimeout(() => {
    state.dropped = null;
    close();
  }, remaining);
}
function undo() {
  if (!state.dropped) return;
  clearTimeout(timer);
  undoRecord(state.dropped);
  state.dropped = null;
  render();
  announce('drop undone');
}
export function menu(type, x, y) {
  close();
  const host = $('#extension-menu');
  host.hidden = false;
  host.replaceChildren(fragment(`${type}-menu`));
  const root = $('.cmw11', host);
  root.setAttribute('role', 'menu');
  root.setAttribute('aria-label', `${type} context menu`);
  root.style.left = `${Math.max(8, Math.min(x, innerWidth - 306))}px`;
  root.style.top = `${Math.max(40, Math.min(y, innerHeight - 230))}px`;
  $$('.i', root).forEach((item) => button(item, item.textContent.trim(), 'menuitem'));
  $('.i.on', root).dataset.capture = type;
  $('.i.on', root).focus();
}
export function wire() {
  const toolbar = $('.exw11 > span.on');
  button(toolbar, 'Send page to Brief');
  toolbar.onclick = () => (state.open ? close() : open());
  document.addEventListener('click', (event) => {
    const target = event.target.closest('[role="button"], [role="radio"], [role="menuitem"]');
    if (!target) return;
    if (target.dataset.capture) return open(target.dataset.capture);
    if (target.matches('.cmw11 .i')) return boundary(target.textContent.trim());
    if (target.matches('.chp')) {
      state[target.dataset.group] = target.dataset.value === 'to brief' ? '' : target.dataset.value;
      save();
      updateChoices();
      return;
    }
    if (target.matches('.go')) drop();
    else if (target.matches('.lk11w .x')) {
      state.link = false;
      save();
      render();
    } else if (target.matches('.sh')) boundary('change shelf');
    else if (target.matches('.bt10w.gh')) undo();
    else if (target.getAttribute('aria-label') === 'Open it')
      boundary('open captured brief', { id: state.dropped.record.id });
    else if (target.getAttribute('aria-label') === 'Sign in at brief.app') {
      boundary('sign in at brief.app');
    }
  });
  document.addEventListener('keydown', (event) => {
    if (event.altKey && event.shiftKey && event.key.toLowerCase() === 'b') {
      event.preventDefault();
      return open();
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      $('#extension-menu').hidden = true;
      return close();
    }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z' && state.dropped) {
      event.preventDefault();
      return undo();
    }
    const target = event.target;
    if (target.id === 'extension-editor' && event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      return drop();
    }
    if (target.id === 'extension-editor' && event.key === 'Tab' && !event.shiftKey && state.signed) {
      event.preventDefault();
      return ($('.fi .chp.on') || $('.fi .chp'))?.focus();
    }
    if (target.matches('.chp') && ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
      event.preventDefault();
      const chips = $$('.chp', target.parentElement),
        i = chips.indexOf(target);
      chips[
        event.key === 'Home'
          ? 0
          : event.key === 'End'
            ? chips.length - 1
            : (i + (event.key === 'ArrowRight' ? 1 : chips.length - 1)) % chips.length
      ].click();
      ($('.chp.on', target.parentElement) || chips[0]).focus();
      return;
    }
    if (target.matches('.cmw11 .i') && ['ArrowDown', 'ArrowUp'].includes(event.key)) {
      event.preventDefault();
      const items = $$('.i', target.parentElement),
        i = items.indexOf(target);
      items[(i + (event.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length].focus();
      return;
    }
    if (
      target.matches('[role="button"], [role="radio"], [role="menuitem"]') &&
      ['Enter', ' '].includes(event.key)
    ) {
      event.preventDefault();
      target.click();
    }
  });
  $('#extension-article').addEventListener('contextmenu', (event) => {
    event.preventDefault();
    menu(event.target.closest('.im11') ? 'picture' : 'selection', event.clientX, event.clientY);
  });
  $('#extension-popup').addEventListener('mouseenter', () => {
    if (state.dropped) pause();
  });
  $('#extension-popup').addEventListener('mouseleave', () => {
    if (state.dropped) resume();
  });
  $('#extension-popup').addEventListener('focusin', () => {
    if (state.dropped) pause();
  });
  $('#extension-popup').addEventListener('focusout', (event) => {
    if (state.dropped && !event.currentTarget.contains(event.relatedTarget)) resume();
  });
  $('#extension-scene').onchange = (event) => {
    const value = event.target.value;
    if (['selection', 'picture'].includes(value)) {
      state.type = value;
      save();
      return menu(value, innerWidth / 2, value === 'picture' ? 360 : 252);
    }
    if (value === 'signed-out') {
      state.signed = false;
      localStorage.setItem('brief.extension.signed', 'false');
    } else if (value === 'page') {
      state.signed = true;
      state.type = 'page';
      state.link = true;
      localStorage.setItem('brief.extension.signed', 'true');
    } else {
      state.offline = value === 'offline';
      localStorage.setItem('brief.extension.offline', String(state.offline));
      if (!state.offline) announce(`${reconnect()} landed`);
    }
    state.dropped = null;
    clearTimeout(timer);
    open();
  };
  window.addEventListener('online', () => {
    state.offline = false;
    reconnect();
    announce('connection restored');
  });
  window.addEventListener('offline', () => {
    state.offline = true;
  });
  window.addEventListener('pagehide', save);
  document.addEventListener('click', (event) => {
    if (!event.target.closest('#extension-menu') && !$('#extension-menu').hidden)
      $('#extension-menu').hidden = true;
  });
  return draft();
}
