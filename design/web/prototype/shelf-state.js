export const shelves = ['every shelf', 'apps', 'minecraft mods', 'school'];
const project = (id, color, icon, briefs, extra = {}) => ({
  id,
  name: id,
  color,
  icon,
  briefs,
  shelf: 'apps',
  ...extra,
});
export const state = {
  shelf: 'apps',
  folder: null,
  expanded: [],
  fresh: [],
  items: [
    { id: 'ping', name: 'ping', folder: true, shelf: 'apps' },
    { id: 'home', name: 'home', folder: true, shelf: 'apps' },
    project('brief', '#A3E635', 'p-term', 24, { pinned: true, glitches: 3 }),
    project('solar', '#8B5CF6', 'p-sun', 9, {
      pinned: true,
      repo: 'MichalDakowicz/solar',
      path: '~/dev/solar',
    }),
    project('mathcoach', '#F43F5E', 'p-sigma', 12, { glitches: 1 }),
    project('portfolio', '#F59E0B', 'p-globe', 5),
    project('shader lab', '#22D3EE', 'p-spark', 2),
    project('blog', '#06B6D4', 'p-note', 6),
    project('dotfiles', '#F97316', 'p-layers', 3),
    project('ping general', '#2E3238', 'p-pulse', 0, { parent: 'ping' }),
    project('radar', '#3B82F6', 'p-radar', 6, { parent: 'ping' }),
    project('sonar', '#10B981', 'p-sonar', 3, { parent: 'ping', glitches: 2 }),
    project('lidar', '#2E3238', 'p-lidar', 2, { parent: 'ping' }),
    project('server', '#2E3238', 'p-server', 4, { parent: 'home' }),
    project('notes', '#22D3EE', 'p-note', 7, { parent: 'home' }),
    project('house', '#2E3238', 'p-house', 0, { parent: 'home' }),
  ],
};
const key = 'brief.web.shelf.v1',
  listeners = new Set();
try {
  const saved = JSON.parse(localStorage.getItem(key));
  if (saved) Object.assign(state, saved, { fresh: [] });
} catch {
  /* Local fixture. */
}
const route = location.hash.match(/^#\/projects\/([^/]+)(?:\/([^/]+))?/);
if (route) {
  try {
    const shelf = decodeURIComponent(route[1]),
      folder = route[2] ? decodeURIComponent(route[2]) : null;
    if (shelves.includes(shelf)) state.shelf = shelf;
    state.folder = state.items.some((item) => item.id === folder && item.folder) ? folder : null;
  } catch {
    /* Ignore an incomplete review URL. */
  }
}
state.items.forEach((item) => {
  if (item.parent === 'home') {
    if (item.id === 'server') {
      item.name = 'home server';
      item.briefs = 4;
    }
    if (item.id === 'house') item.name = 'home general';
    if (item.id === 'notes') item.briefs = 7;
  }
});
export const find = (id) => state.items.find((item) => item.id === id);
export const children = (id) =>
  state.items
    .filter((item) => item.parent === id)
    .sort((a, b) => Number(b.name.endsWith(' general')) - Number(a.name.endsWith(' general')));
export const escapeHtml = (text) =>
  String(text).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
export const icon = (id, size = 18) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><use href="#i-${id}"></use></svg>`;
export function subscribe(fn) {
  listeners.add(fn);
}
export function update(values = {}) {
  Object.assign(state, values);
  history.replaceState(
    null,
    '',
    '#/projects/' +
      encodeURIComponent(state.shelf) +
      (state.folder ? '/' + encodeURIComponent(state.folder) : ''),
  );
  try {
    localStorage.setItem(key, JSON.stringify(state));
  } catch {
    announce('this browser could not save the change');
  }
  listeners.forEach((fn) => fn());
}
window.addEventListener('storage', (event) => {
  if (event.key !== key || !event.newValue) return;
  Object.assign(state, JSON.parse(event.newValue), { fresh: [] });
  listeners.forEach((fn) => fn());
});
export function announce(text) {
  document.querySelector('#status').textContent = text;
}
export function boundary(action, detail = {}) {
  announce(action);
  document.dispatchEvent(new CustomEvent('prototype:navigate', { detail: { action, ...detail } }));
}
let undoAction, timer;
export function toast(message, undo) {
  undoAction = undo;
  clearTimeout(timer);
  const element = document.querySelector('#shelf-toast');
  element.hidden = false;
  element.querySelector('span').textContent = message;
  timer = setTimeout(() => {
    element.hidden = true;
    undoAction = null;
  }, 6000);
}
export function undo() {
  if (!undoAction) return false;
  const action = undoAction;
  undoAction = null;
  clearTimeout(timer);
  action();
  document.querySelector('#shelf-toast').hidden = true;
  announce('undone');
  return true;
}
export function mutate(message, fn, fresh = []) {
  const before = structuredClone(state.items);
  fn();
  update({ fresh });
  toast(message, () => update({ items: before, fresh: [] }));
}
export function band(item) {
  return item.folder ? 'folder' : item.pinned ? 'pinned' : 'project';
}
export function visibleItems() {
  return state.items
    .filter(
      (item) =>
        (state.shelf === 'every shelf' || item.shelf === state.shelf) &&
        (state.folder ? item.parent === state.folder : !item.parent),
    )
    .sort(
      (a, b) =>
        ['folder', 'pinned', 'project'].indexOf(band(a)) -
        ['folder', 'pinned', 'project'].indexOf(band(b)),
    );
}
export function stepShelf(direction) {
  update({
    shelf: shelves[(shelves.indexOf(state.shelf) + direction + shelves.length) % shelves.length],
    folder: null,
    expanded: [],
    fresh: [],
  });
}
export function routeFolder(id) {
  update({ folder: id, expanded: [], fresh: [] });
  history.replaceState(
    null,
    '',
    id
      ? '#/projects/' + encodeURIComponent(state.shelf) + '/' + encodeURIComponent(id)
      : '#/projects/' + encodeURIComponent(state.shelf),
  );
}
export function openProject(id, where = 'here') {
  if (where === 'tab') {
    const tabs = document.querySelector('#shelf-tabs');
    if (!tabs.querySelector(`[data-tab="${CSS.escape(id)}"]`)) {
      const button = document.createElement('button');
      button.dataset.tab = id;
      button.role = 'tab';
      button.setAttribute('aria-selected', 'false');
      button.textContent = find(id).name;
      button.onclick = () => {
        tabs
          .querySelectorAll('[role=tab]')
          .forEach((tab) => tab.setAttribute('aria-selected', String(tab === button)));
        find(id).folder ? routeFolder(id) : boundary('open project', { id });
      };
      tabs.append(button);
    }
  }
  boundary('open project', { id, where });
}
export function confirmDrop(id, trigger) {
  const item = find(id),
    dialog = document.querySelector('#drop-project');
  document.querySelector('#drop-title').textContent = item.folder
    ? 'drop this folder?'
    : 'drop this project?';
  document.querySelector('#drop-copy').textContent = item.folder
    ? `${item.name} goes away; its projects stay on the shelf.`
    : `${item.name} goes away; its ${item.briefs} briefs move to the inbox. Nothing in them is lost.`;
  const close = () => {
    dialog.close();
    if (trigger?.isConnected) trigger.focus();
    else document.querySelector('[data-tile]')?.focus();
  };
  document.querySelector('#keep-project').onclick = close;
  document.querySelector('#confirm-project-drop').onclick = () => {
    mutate('dropped ' + item.name, () => {
      state.items = state.items
        .filter((row) => row.id !== id)
        .map((row) => (row.parent === id ? { ...row, parent: null } : row));
    });
    if (state.folder === id) routeFolder(null);
    close();
  };
  dialog.oncancel = (event) => {
    event.preventDefault();
    close();
  };
  dialog.onkeydown = (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      document.querySelector('#confirm-project-drop').click();
    }
  };
  dialog.showModal();
  document.querySelector('#keep-project').focus();
}
