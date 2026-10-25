export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
export const text = (node) => node?.textContent.trim() || '';
export const state = {
  text: '',
  projects: ['brief'],
  kind: null,
  files: [],
  links: [],
  mode: 'one',
  context: 'brief',
  offline: false,
  records: [],
  wide: false,
  busy: false,
};
const fixtures = new Map();
export async function loadFixtures() {
  await Promise.all(
    [
      'dialog',
      'text',
      'link',
      'picture',
      'files',
      'offline',
      'project',
      'inbox',
      'rail',
      'rail-wide',
      'zone',
      'ghost',
      'pin-label',
      'toast',
      'icons',
    ].map(async (name) => {
      const response = await fetch(`quick-${name}.html`);
      if (!response.ok) throw new Error(`Missing quick dump fixture: ${name}`);
      fixtures.set(name, await response.text());
    }),
  );
}
export function fragment(name) {
  const template = document.createElement('template');
  template.innerHTML = fixtures.get(name);
  return template.content.cloneNode(true);
}
export function button(node, label = text(node)) {
  node.tabIndex = 0;
  node.setAttribute('role', 'button');
  if (label) node.setAttribute('aria-label', label);
}
export function announce(message) {
  $('#quick-status').textContent = message;
}
export function boundary(action) {
  document.dispatchEvent(new CustomEvent('prototype:navigate', { detail: { source: 'W1101', action } }));
  announce(action);
}
export function kind() {
  if (state.kind) return state.kind;
  if (state.files.length) return 'glitch';
  if (state.links.length) return 'research';
  if (/lane heads|icons|colou?r|design/i.test(state.text)) return 'design';
  if (/crash|bug|fix|loop|broken/i.test(state.text)) return 'glitch';
  return 'idea';
}
export function draft() {
  const { text, projects, kind, files, links, mode, context } = state;
  return { text, projects, kind, files, links, mode, context };
}
export function pendingCount() {
  return state.records.filter((record) => record.status === 'waiting').length;
}
export function reducedMotion() {
  const mode = document.documentElement.dataset.motion;
  return mode === 'reduced' || (mode !== 'full' && matchMedia('(prefers-reduced-motion: reduce)').matches);
}
