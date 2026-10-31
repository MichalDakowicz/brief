export const kinds = ['glitch', 'removal', 'idea', 'question', 'research', 'copy', 'design'];
export const state = {
  title: 'fix the redirect loop after google sign-in',
  status: 'up next',
  kind: 'glitch',
  importance: 'high',
  agent: null,
  pictures: [],
  pictureNotes: [],
  history: [],
  archived: false,
};
const listeners = new Set();
export const subscribe = (listener) => listeners.add(listener);
export function update(values = {}) {
  Object.assign(state, values);
  listeners.forEach((listener) => listener());
}
export const html = (text) =>
  String(text).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
export const icon = (name, size = 18) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><use href="#i-${name}"></use></svg>`;
export function announce(text) {
  document.querySelector('#brief-status').textContent = text;
}
export function boundary(action, detail = {}) {
  announce(action);
  document.dispatchEvent(
    new CustomEvent('prototype:navigate', { detail: { action, brief: 'redirect', ...detail } }),
  );
}
export const fullMotion = () =>
  document.body.dataset.motion === 'full' ||
  (document.body.dataset.motion !== 'reduced' &&
    !matchMedia('(prefers-reduced-motion: reduce)').matches);
let undoAction, timer;
export function toast(text, undo) {
  clearTimeout(timer);
  undoAction = undo;
  const node = document.querySelector('#brief-toast');
  node.hidden = false;
  node.querySelector('span').textContent = text;
  node.querySelector('button').hidden = !undo;
  timer = setTimeout(() => {
    node.hidden = true;
    undoAction = null;
  }, 6000);
}
export function undo() {
  if (!undoAction) return false;
  const action = undoAction;
  undoAction = null;
  action();
  document.querySelector('#brief-toast').hidden = true;
  announce('undone');
  return true;
}

export const stateIcon = (status) =>
  ({
    'up next': 'circ',
    'on it': 'arcs',
    'on it · you': 'arcs',
    done: 'check',
    parked: 'park',
    'needs you': 'fail',
    back: 'v-back',
  })[status] || 'circ';
export const importanceIcon = (value, size = 15) =>
  value === 'normal' ? '' : icon(value === 'high' ? 'imp-hi' : 'imp-lo', size);
