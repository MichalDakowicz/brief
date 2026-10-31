const key = 'brief.web.capture.v1';
export const fixtures = [
  ['fix the redirect loop', 'brief', '2m', 'glitch'],
  ['cosmic colour for the hub', 'solar', '1h', 'idea'],
  ['which auth provider?', 'to brief', '3h', 'question'],
  ['onboarding copy, shorter', 'to brief', '5h', 'copy'],
  ['rail icons at 20 px', 'brief', 'yesterday', 'design'],
  ['how others do share sheets', 'to brief', 'yesterday', 'research'],
  ['drop the stats tab', 'brief', '2d', 'removal'],
].map(([title, project, time, kind], index) => ({
  id: 'fixture-' + index,
  title,
  project,
  time,
  kind,
  notes: [],
}));
export const state = {
  draft: '',
  raw: false,
  shelf: 'apps',
  projects: [],
  kind: null,
  picture: null,
  entries: structuredClone(fixtures),
};
const listeners = new Set();
let undoAction, undoTimer;
try {
  const saved = JSON.parse(localStorage.getItem(key) || 'null');
  if (saved) Object.assign(state, saved);
} catch {
  /* Fresh browser fixture. */
}
export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
export function change(values) {
  Object.assign(state, values);
  try {
    localStorage.setItem(key, JSON.stringify(state));
  } catch {
    announce('draft could not fit in this browser');
  }
  listeners.forEach((listener) => listener());
}
window.addEventListener('storage', (event) => {
  if (event.key !== key || !event.newValue) return;
  try {
    Object.assign(state, JSON.parse(event.newValue));
    listeners.forEach((listener) => listener());
  } catch {
    /* Ignore malformed local data. */
  }
});
export function announce(text) {
  document.querySelector('#status').textContent = text;
}
export function boundary(action, detail = {}) {
  announce(action);
  document.dispatchEvent(new CustomEvent('prototype:navigate', { detail: { action, ...detail } }));
}
export function icon(name, size = 18) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><use href="#i-${name}"></use></svg>`;
}
export function escapeHtml(text) {
  return String(text).replace(
    /[&<>"']/g,
    (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char],
  );
}
export function lines(html = state.draft) {
  const element = document.createElement('div');
  element.innerHTML = html;
  element.querySelectorAll('br').forEach((br) => br.replaceWith('\n'));
  element.querySelectorAll('div,p').forEach((block) => {
    block.append('\n');
  });
  return element.textContent
    .split(/\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}
export function guessedKind() {
  return state.kind || (/crash|bug|fix|loop|broken/i.test(lines().join(' ')) ? 'glitch' : null);
}
export function toast(message, undo) {
  undoAction = undo;
  clearTimeout(undoTimer);
  const element = document.querySelector('#capture-toast');
  element.hidden = false;
  element.querySelector('span').textContent = message;
  undoTimer = setTimeout(() => {
    element.hidden = true;
    undoAction = null;
  }, 6000);
}
export function undo() {
  if (!undoAction) return false;
  const action = undoAction;
  undoAction = null;
  clearTimeout(undoTimer);
  document.querySelector('#capture-toast').hidden = true;
  action();
  announce('undone');
  return true;
}
export function drop() {
  const text = lines();
  if (!text.length && !state.picture) return;
  const before = { draft: state.draft, entries: state.entries, picture: state.picture };
  const thoughts = state.raw ? text : [text[0] || 'picture'];
  const now = Date.now();
  const added = thoughts.map((title, index) => ({
    id: 'drop-' + now + '-' + index,
    title,
    notes: state.raw ? [] : text.slice(1),
    kind: guessedKind() || 'idea',
    project: state.projects.length ? state.projects.join(', ') : 'to brief',
    time: 'now',
    picture: state.picture,
  }));
  change({ entries: [...added, ...state.entries].slice(0, 20), draft: '', picture: null });
  toast(
    state.projects.length
      ? `filed to ${state.projects.join(', ')}`
      : `dropped ${added.length} ${added.length === 1 ? 'brief' : 'briefs'}`,
    () => change(before),
  );
  document.querySelector('#editor')?.focus();
}
export function confirmDrop(ids, trigger) {
  const dialog = document.querySelector('#drop-confirm');
  const title = document.querySelector('#confirm-title');
  title.textContent = ids.length > 1 ? 'drop these briefs?' : 'drop this brief?';
  document.querySelector('#confirm-copy').textContent =
    ids.length > 1
      ? `${ids.length} briefs go to the archive with their lines; undo stays for a few seconds.`
      : `${state.entries.find((entry) => entry.id === ids[0]).title} goes to the archive with its lines; undo stays for a few seconds.`;
  dialog.showModal();
  document.querySelector('#keep').focus();
  const close = () => {
    dialog.close();
    trigger?.isConnected ? trigger.focus() : document.querySelector('[role="option"]')?.focus();
  };
  document.querySelector('#keep').onclick = close;
  document.querySelector('#confirm-drop').onclick = () => {
    const entries = state.entries;
    change({ entries: entries.filter((entry) => !ids.includes(entry.id)) });
    close();
    toast(`dropped ${ids.length} ${ids.length === 1 ? 'brief' : 'briefs'}`, () =>
      change({ entries }),
    );
  };
  dialog.oncancel = (event) => {
    event.preventDefault();
    close();
  };
  dialog.onkeydown = (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      document.querySelector('#confirm-drop').click();
    }
    if (event.key === 'Tab') {
      event.preventDefault();
      (document.activeElement.id === 'keep'
        ? document.querySelector('#confirm-drop')
        : document.querySelector('#keep')
      ).focus();
    }
  };
}
document.querySelector('#undo').addEventListener('click', undo);
document.addEventListener('keydown', (event) => {
  if (
    (event.ctrlKey || event.metaKey) &&
    event.key.toLowerCase() === 'z' &&
    !document.querySelector('dialog[open]') &&
    undo()
  )
    event.preventDefault();
});
try {
  document.body.dataset.motion = localStorage.getItem('brief.w001.motion') || 'system';
} catch {
  /* Follow system preference. */
}
