export const kinds = ['glitch', 'removal', 'idea', 'question', 'research', 'copy', 'design'];
export const fixture = [
  [
    'auth',
    'which auth provider?',
    'question',
    'needs you',
    '',
    'claude asks: which provider should sign-in support first? i can wire one now and the other later.',
  ],
  [
    'redirect',
    'fix the redirect loop',
    'glitch',
    'on it',
    'high · claude · 2m',
    'editing src/routes/auth.ts',
  ],
  [
    'icons',
    'rail icons at 20 px',
    'design',
    'on it',
    'codex · 14m',
    'resizing 14 icons in src/ui/rail',
  ],
  ['share', 'share sheet loses the kind', 'glitch', 'back', 'claude · back 5m ago'],
  ['splash', 'new splash colour', 'design', 'up next', '40m · 2 notes'],
  ['swipe', 'swipe between projects', 'idea', 'up next', 'yesterday · 3 notes'],
  ['tray', 'a tray for briefs on desktop', 'idea', 'up next', '3h'],
  ['copy', 'onboarding copy, shorter', 'copy', 'up next', 'yesterday'],
  ['stats', 'drop the stats tab', 'removal', 'up next', 'yesterday'],
  ['research', 'how others do share sheets', 'research', 'up next', 'low · 2d'],
].map(([id, title, kind, status, meta, line]) => ({
  id,
  title,
  kind,
  status,
  meta,
  line,
  notes: [],
}));
export const state = {
  rows: structuredClone(fixture),
  folded: [],
  figures: true,
  view: 'state',
  draft: '',
  kind: null,
};
const key = 'brief.web.project.v1',
  listeners = new Set();
try {
  Object.assign(state, JSON.parse(localStorage.getItem(key) || '{}'));
} catch {
  /* Local review fixture. */
}
export const find = (id) => state.rows.find((row) => row.id === id);
export const html = (text) =>
  String(text).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
export const icon = (name, size = 18) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><use href="#i-${name}"></use></svg>`;
export function subscribe(fn) {
  listeners.add(fn);
}
export function update(values = {}) {
  Object.assign(state, values);
  if (Object.hasOwn(values, 'view')) {
    const url = new URL(location.href);
    state.view === 'board'
      ? url.searchParams.set('view', 'board')
      : url.searchParams.delete('view');
    history.replaceState(null, '', url);
  }
  try {
    localStorage.setItem(key, JSON.stringify(state));
  } catch {
    announce('this browser could not save the change');
  }
  listeners.forEach((fn) => fn());
}
window.addEventListener('storage', (event) => {
  if (event.key === key && event.newValue) {
    Object.assign(state, JSON.parse(event.newValue));
    listeners.forEach((fn) => fn());
  }
});
export function announce(text) {
  document.querySelector('#project-status').textContent = text;
}
export function boundary(action, detail = {}) {
  announce(action);
  document.dispatchEvent(new CustomEvent('prototype:navigate', { detail: { action, ...detail } }));
}
let undoAction, timer;
export function toast(message, action) {
  undoAction = action;
  clearTimeout(timer);
  const node = document.querySelector('#project-toast');
  node.hidden = false;
  node.querySelector('span').textContent = message;
  timer = setTimeout(() => {
    node.hidden = true;
    undoAction = null;
  }, 6000);
}
export function undo() {
  if (!undoAction) return false;
  const action = undoAction;
  undoAction = null;
  clearTimeout(timer);
  action();
  document.querySelector('#project-toast').hidden = true;
  announce('undone');
  return true;
}
export function mutate(message, fn) {
  const before = structuredClone(state.rows);
  fn();
  update();
  toast(message, () => update({ rows: before }));
}
export function setStatus(ids, status) {
  mutate(status === 'on it' ? "you're on it" : 'set to ' + status, () => {
    state.rows = state.rows.map((row) =>
      ids.includes(row.id)
        ? {
            ...row,
            status,
            meta: status === 'on it' ? 'you · on it since now' : 'now',
            user: status === 'on it',
            line: null,
          }
        : row,
    );
  });
}
export function reorder(id, direction) {
  const row = find(id);
  if (row.status !== 'up next') return;
  const rows = state.rows.filter((row) => row.status === 'up next'),
    index = rows.indexOf(row),
    other = rows[index + direction];
  if (!other) return;
  mutate('moved ' + row.title, () => {
    const a = state.rows.indexOf(row),
      b = state.rows.indexOf(other);
    [state.rows[a], state.rows[b]] = [state.rows[b], state.rows[a]];
  });
  announce(row.title + ', place ' + (index + direction + 1) + ' of ' + rows.length);
}
export function openBrief(id, where = 'here') {
  if (where === 'tab') {
    const tabs = document.querySelector('#project-tabs');
    if (!tabs.querySelector(`[data-opened="${CSS.escape(id)}"]`)) {
      const button = document.createElement('button');
      button.role = 'tab';
      button.setAttribute('aria-selected', 'false');
      button.dataset.opened = id;
      button.textContent = find(id).title;
      button.onclick = () => boundary('open brief', { id });
      tabs.append(button);
    }
  }
  boundary('open brief', { id, where });
}
export async function copy(ids) {
  await navigator.clipboard.writeText(
    state.rows
      .filter((row) => ids.includes(row.id))
      .map((row) => [row.title, ...row.notes].join('\n'))
      .join('\n'),
  );
  announce('copied');
}
export function confirmDrop(ids, trigger) {
  const dialog = document.querySelector('#project-drop'),
    close = () => {
      dialog.close();
      if (trigger?.isConnected) trigger.focus();
      else document.querySelector(state.view === 'board' ? '[data-card]' : '[data-row]')?.focus();
    };
  document.querySelector('#project-drop-title').textContent =
    ids.length > 1 ? 'drop these briefs?' : 'drop this brief?';
  document.querySelector('#project-drop-copy').textContent =
    ids.length > 1
      ? `${ids.length} briefs go to the archive with their lines; undo stays for a few seconds.`
      : `${find(ids[0]).title} goes to the archive with its lines; undo stays for a few seconds.`;
  document.querySelector('#project-keep').onclick = close;
  document.querySelector('#project-confirm-drop').onclick = () => {
    mutate('dropped ' + ids.length + ' ' + (ids.length === 1 ? 'brief' : 'briefs'), () => {
      state.rows = state.rows.map((row) =>
        ids.includes(row.id) ? { ...row, status: 'archive' } : row,
      );
    });
    close();
  };
  dialog.oncancel = (event) => {
    event.preventDefault();
    close();
  };
  dialog.onkeydown = (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      document.querySelector('#project-confirm-drop').click();
    }
  };
  dialog.showModal();
  document.querySelector('#project-keep').focus();
}
