import { $, $$, state, results, sets, boundary, announce } from './search-model.js';
import { render } from './search-view.js';

let lastUndo, toastTimer, opener;
export function picked(record = null) {
  return record ? [record] : results().filter((row) => state.selected.has(row.id));
}
export function select(index, range = false) {
  const rows = results(),
    record = rows[index];
  if (!record) return;
  if (range) {
    for (let i = Math.min(state.anchor, index); i <= Math.max(state.anchor, index); i++)
      state.selected.add(rows[i].id);
  } else {
    state.anchor = index;
    if (state.selected.has(record.id)) state.selected.delete(record.id);
    else state.selected.add(record.id);
  }
  state.ring = index;
  render();
  $(`#search-result-${index}`)?.focus();
}
export function toast(message, undo = null) {
  clearTimeout(toastTimer);
  lastUndo = undo;
  const host = $('#search-toast');
  host.replaceChildren(document.createTextNode(message));
  host.hidden = false;
  if (undo) {
    const action = document.createElement('button');
    action.textContent = 'undo';
    action.onclick = undoLast;
    host.append(action);
  }
  toastTimer = setTimeout(() => {
    host.hidden = true;
    lastUndo = null;
  }, 6000);
  announce(message);
}
export function undoLast() {
  if (lastUndo) {
    lastUndo();
    lastUndo = null;
    $('#search-toast').hidden = true;
    render();
    announce('undone');
  }
}
function changeRows(rows, key, value) {
  const previous = rows.map((row) => [row.id, state.edits.get(row.id)]);
  const projects = rows.map((row) => [row.id, row.project]);
  rows.forEach((row) => state.edits.set(row.id, { ...state.edits.get(row.id), [key]: value }));
  if (key === 'project') {
    for (const records of sets.values())
      records.forEach((row) => {
        if (rows.some((item) => item.id === row.id)) row.project = value;
      });
  }
  state.selected.clear();
  render();
  toast(`${rows.length} ${key === 'status' ? value : 'moved to ' + value}`, () => {
    previous.forEach(([id, edit]) => (edit ? state.edits.set(id, edit) : state.edits.delete(id)));
    if (key === 'project')
      for (const records of sets.values())
        records.forEach((row) => {
          const old = projects.find(([id]) => id === row.id);
          if (old) row.project = old[1];
        });
  });
}
export function drop(rows) {
  if (!rows.length) return;
  const dialog = $('#confirm');
  opener = document.activeElement;
  $('#confirm-title').textContent = rows.length > 1 ? 'drop these briefs?' : 'drop this brief?';
  $('#confirm-copy').textContent =
    rows.length > 1
      ? `${rows.length} briefs go to the archive with their lines; undo stays for a few seconds.`
      : `${rows[0].title} goes to the archive with its lines; undo stays for a few seconds.`;
  $('#drop').onclick = () => {
    dialog.close();
    changeRows(rows, 'status', 'archive');
  };
  $('#keep').onclick = () => dialog.close();
  dialog.showModal();
  $('#keep').focus();
}
export function menu(target, rows, kind = 'more') {
  const host = $('#search-menu');
  host.replaceChildren();
  const values =
    kind === 'status'
      ? ['up next', 'on it', 'needs you', 'back', 'done', 'parked', 'archive']
      : kind === 'project'
        ? ['brief', 'solar', 'brief web', 'home server', 'to brief']
        : ['open', 'open beside', 'send to agent', 'set state', 'move', 'copy', 'drop'];
  values.forEach((value) => {
    const item = document.createElement('button');
    item.setAttribute('role', 'menuitem');
    item.textContent = value;
    item.onclick = async () => {
      host.hidden = true;
      if (kind !== 'more') return changeRows(rows, kind === 'status' ? 'status' : 'project', value);
      if (value === 'set state' || value === 'move')
        return menu(target, rows, value === 'move' ? 'project' : 'status');
      if (value === 'copy') {
        await navigator.clipboard.writeText(rows.map((row) => row.title).join('\n'));
        toast('copied');
      } else if (value === 'drop') drop(rows);
      else if (value === 'open' || value === 'open beside')
        document.dispatchEvent(
          new CustomEvent('search:open', { detail: { record: rows[0], beside: value === 'open beside' } }),
        );
      else boundary('send to agent', { titles: rows.map((row) => row.title) });
    };
    host.append(item);
  });
  const box = target.getBoundingClientRect();
  host.style.left = `${Math.min(box.left, innerWidth - 248)}px`;
  host.style.top = `${Math.min(box.bottom + 6, innerHeight - values.length * 36 - 24)}px`;
  host.hidden = false;
  $('button', host).focus();
}
export function capture(value = state.query) {
  const stored = JSON.parse(localStorage.getItem('brief.search.captures') || '[]');
  stored.unshift({ text: value, projects: [...state.project] });
  localStorage.setItem('brief.search.captures', JSON.stringify(stored));
  boundary('capture', { text: value, projects: state.project });
  toast('dropped · local brief fixture');
}
export function wireSelection() {
  $('#search-bulk').addEventListener('click', async (event) => {
    const action = event.target.closest('[aria-label]')?.getAttribute('aria-label');
    const rows = picked();
    if (action === 'let go') {
      state.selected.clear();
      render();
    } else if (action === 'drop') drop(rows);
    else if (action === 'copy') {
      await navigator.clipboard.writeText(rows.map((row) => row.title).join('\n'));
      toast('copied');
    } else if (action === 'set state' || action === 'move')
      menu(event.target.closest('[aria-label]'), rows, action === 'move' ? 'project' : 'status');
    else if (action === 'send to agent')
      boundary('send picked to agent', { titles: rows.map((row) => row.title) });
  });
  $('#confirm').addEventListener('close', () =>
    opener?.isConnected ? opener.focus() : $('#search-query').focus(),
  );
  $('#confirm').addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      $('#drop').click();
    }
  });
  $('#search-menu').addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      $('#search-menu').hidden = true;
      $('#search-query').focus();
    }
    if (['ArrowDown', 'ArrowUp'].includes(event.key)) {
      event.preventDefault();
      const items = $$('#search-menu button'),
        index = items.indexOf(document.activeElement);
      items[(index + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length].focus();
    }
  });
  document.addEventListener('pointerdown', (event) => {
    if (!event.target.closest('#search-menu, #search-bulk, [data-action="more"]'))
      $('#search-menu').hidden = true;
  });
  $('#search-toast').addEventListener('mouseenter', () => clearTimeout(toastTimer));
  $('#search-toast').addEventListener('mouseleave', () => {
    toastTimer = setTimeout(() => {
      $('#search-toast').hidden = true;
    }, 6000);
  });
}
