export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
export const templates = new Map();
export const quote =
  'The fix is to let the callback route through without a session check, then check once it has set the cookie.';
export const page = {
  title: 'Redirect loops in OAuth callbacks',
  url: 'https://auth0.com/blog/redirect-loops',
};
export const state = {
  text: '',
  project: '',
  kind: null,
  type: 'page',
  link: true,
  signed: true,
  offline: false,
  open: true,
  dropped: null,
};
export async function load() {
  const names = [
    'icons',
    'toolbar',
    'article',
    'page',
    'selection',
    'selection-menu',
    'picture-menu',
    'dropped',
    'signed-out',
  ];
  await Promise.all(
    names.map(async (name) => {
      const response = await fetch(`extension-${name}.html`);
      if (!response.ok) throw Error(`Missing extension fixture: ${name}`);
      const template = document.createElement('template');
      template.innerHTML = await response.text();
      templates.set(name, template);
    }),
  );
}
export const fragment = (name) => templates.get(name).content.cloneNode(true);
export function kind() {
  if (state.kind) return state.kind;
  if (/bug|crash|broken|fix/i.test(state.text)) return 'glitch';
  if (/idea|could|should/i.test(state.text)) return 'idea';
  return 'research';
}
export function draft() {
  return Object.fromEntries(['text', 'project', 'kind', 'type', 'link'].map((key) => [key, state[key]]));
}
export function save() {
  localStorage.setItem('brief.extension.draft', JSON.stringify(draft()));
}
export function announce(value) {
  $('#extension-status').textContent = value;
}
export function button(node, name, role = 'button') {
  node.setAttribute('role', role);
  node.setAttribute('aria-label', name);
  node.tabIndex = 0;
}
export function boundary(action, detail = {}) {
  document.dispatchEvent(
    new CustomEvent('prototype:boundary', { detail: { board: 'W1103', action, ...detail } }),
  );
  announce(action);
}
