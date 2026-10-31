export const kinds = ['glitch', 'removal', 'idea', 'question', 'research', 'copy', 'design'];
export const fixture = [
  ['sync', 'sync drops the last note offline', 'glitch', 'today', 'high · dump · 20m'],
  ['login', 'login crashes on android 14', 'glitch', 'today', 'crash log · android · 1h'],
  ['digest', 'weekly digest for solar', 'idea', 'today', 'chrome · 2h'],
  ['widgets', 'how other apps do home widgets', 'research', 'today', 'desk · 5h · 2 notes'],
  ['listing', 'store listing, shorter', 'copy', 'yesterday', 'low · dump · yesterday'],
  [
    'grading',
    'should mathcoach grade partial answers?',
    'question',
    'yesterday',
    'dump · yesterday',
  ],
  ['maps', 'dark map tiles', 'design', 'mon 12 oct', 'lidar was dropped · mon'],
  ['api', 'drop the old api route', 'removal', 'mon 12 oct', 'desk · mon'],
].map(([id, title, kind, day, meta], index) => ({ id, title, kind, day, meta, order: index }));
export const state = {
  rows: structuredClone(fixture),
  needs: true,
  sort: 'newest first',
  shelf: 'apps',
  projects: [
    ['brief', '#A3E635'],
    ['solar', '#8B5CF6'],
    ['radar', '#3B82F6'],
    ['sonar', '#10B981'],
    ['lidar', '#64748B'],
    ['mathcoach', '#F43F5E'],
    ['portfolio', '#F59E0B'],
    ['shader lab', '#22D3EE'],
  ].map(([name, color]) => ({ name, color, shelf: 'apps' })),
  wide: false,
};
const key = 'brief.web.inbox.v1',
  listeners = new Set();
try {
  Object.assign(state, JSON.parse(localStorage.getItem(key) || '{}'));
} catch {
  /* Local fixtures. */
}
export const html = (text) =>
  String(text).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
export const icon = (name, size = 18) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><use href="#i-${name}"></use></svg>`;
export const find = (id) => state.rows.find((row) => row.id === id);
export const active = () => state.rows.filter((row) => !row.project && !row.archived);
export function subscribe(fn) {
  listeners.add(fn);
}
export function update(values = {}) {
  Object.assign(state, values);
  try {
    localStorage.setItem(key, JSON.stringify(state));
  } catch {
    announce('could not save this browser fixture');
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
  document.querySelector('#inbox-status').textContent = text;
}
export function boundary(action, detail = {}) {
  announce(action);
  document.dispatchEvent(new CustomEvent('prototype:navigate', { detail: { action, ...detail } }));
}
let undoAction, timer, expires, remaining;
export function toast(text, undo, open) {
  undoAction = undo;
  document.querySelector('#inbox-toast-open').hidden = !open;
  document.querySelector('#inbox-toast-open').onclick = open || null;
  clearTimeout(timer);
  document.querySelector('#inbox-toast').hidden = false;
  document.querySelector('#toast-copy').textContent = text;
  document.querySelector('#inbox-undo').hidden = !undo;
  remaining = 6000;
  expires = performance.now() + remaining;
  timer = setTimeout(() => {
    document.querySelector('#inbox-toast').hidden = true;
    undoAction = null;
  }, 6000);
}
export function undo() {
  if (!undoAction) return false;
  const action = undoAction;
  undoAction = null;
  clearTimeout(timer);
  action();
  document.querySelector('#inbox-toast').hidden = true;
  announce('undone');
  return true;
}
export function fileRows(ids, name, newProject = false) {
  const before = structuredClone({ rows: state.rows, projects: state.projects });
  const complete = () => {
    if (newProject)
      state.projects.push({
        name,
        color: '#22D3EE',
        shelf: state.shelf === 'every shelf' ? 'apps' : state.shelf,
      });
    state.rows = state.rows.map((row) => (ids.includes(row.id) ? { ...row, project: name } : row));
    update();
    toast('filed to ' + name, () => update(before));
  };
  const nodes = ids
      .map((id) => document.querySelector(`[data-inbox-row="${CSS.escape(id)}"]`))
      .filter(Boolean),
    full =
      document.body.dataset.motion === 'full' ||
      (document.body.dataset.motion !== 'reduced' &&
        !matchMedia('(prefers-reduced-motion:reduce)').matches);
  if (full && nodes.length) {
    nodes.forEach((node) =>
      node.animate(
        [
          { opacity: 1, transform: 'none' },
          { opacity: 0.35, transform: 'translateX(40px)' },
        ],
        { duration: 200, fill: 'forwards', easing: 'ease-out' },
      ),
    );
    setTimeout(complete, 200);
  } else complete();
}
export function openBrief(id, where = 'here') {
  if (where === 'tab') {
    const tabs = document.querySelector('#inbox-tabs');
    if (!tabs.querySelector(`[data-opened="${CSS.escape(id)}"]`)) {
      const button = document.createElement('button');
      button.role = 'tab';
      button.setAttribute('aria-selected', 'false');
      button.dataset.opened = id;
      button.textContent = id === 'auth' ? 'which auth provider?' : find(id).title;
      button.onclick = () => boundary('open brief', { id });
      tabs.append(button);
    }
  }
  boundary('open brief', { id, where });
}
export function confirmDrop(ids, trigger) {
  const dialog = document.querySelector('#inbox-confirm');
  document.querySelector('#confirm-title').textContent =
    ids.length > 1 ? 'drop these briefs?' : 'drop this brief?';
  document.querySelector('#confirm-copy').textContent =
    'They go to the archive with their lines; undo stays for a few seconds.';
  const close = () => {
    dialog.close();
    if (trigger?.isConnected) trigger.focus();
    else document.querySelector('[data-inbox-row]')?.focus();
  };
  document.querySelector('#inbox-keep').onclick = close;
  document.querySelector('#inbox-drop').onclick = () => {
    const before = structuredClone({ rows: state.rows, needs: state.needs });
    state.rows = state.rows.map((row) => (ids.includes(row.id) ? { ...row, archived: true } : row));
    if (ids.includes('auth')) state.needs = false;
    update();
    close();
    toast('dropped ' + ids.length + ' briefs', () => update(before));
  };
  dialog.oncancel = (event) => {
    event.preventDefault();
    close();
  };
  dialog.onkeydown = (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      document.querySelector('#inbox-drop').click();
    }
    if (event.key === 'Tab') {
      event.preventDefault();
      document
        .querySelector(document.activeElement.id === 'inbox-keep' ? '#inbox-drop' : '#inbox-keep')
        .focus();
    }
  };
  dialog.showModal();
  document.querySelector('#inbox-keep').focus();
}
export function stepSort() {
  const sorts = ['newest first', 'oldest first', 'by type'];
  update({ sort: sorts[(sorts.indexOf(state.sort) + 1) % sorts.length] });
}

const toastNode = document.querySelector('#inbox-toast');
function pauseToast() {
  remaining = Math.max(0, expires - performance.now());
  clearTimeout(timer);
}
function resumeToast() {
  if (toastNode.hidden || toastNode.matches(':hover') || toastNode.contains(document.activeElement))
    return;
  expires = performance.now() + remaining;
  timer = setTimeout(() => {
    toastNode.hidden = true;
    undoAction = null;
  }, remaining);
}
toastNode.addEventListener('pointerenter', pauseToast);
toastNode.addEventListener('pointerleave', resumeToast);
toastNode.addEventListener('focusin', pauseToast);
toastNode.addEventListener('focusout', resumeToast);
