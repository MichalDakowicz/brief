export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
export const templates = new Map();
export const state = { catalog: [], id: 0, target: null, subRow: null, selected: new Set(), undo: null };
export const places = ['tab', 'pin', 'line', 'message', 'picked', 'keyboard', 'field'];
export const placeIds = [7, 9, 11, 14, 20, 1, null];
export async function load() {
  state.catalog = await (await fetch('menus-catalog.json')).json();
  const names = [
    'icons',
    'inbox',
    ...places.map((_, i) => `place-${i}`),
    ...state.catalog.flatMap((item) => Array.from({ length: item.pages }, (_, j) => `item-${item.id}-${j}`)),
  ];
  await Promise.all(
    names.map(async (name) => {
      const response = await fetch(`menus-${name}.html`);
      if (!response.ok) throw Error(`Missing menu fixture ${name}`);
      const template = document.createElement('template');
      template.innerHTML = await response.text();
      templates.set(name, template);
    }),
  );
}
export const fragment = (name) => templates.get(name).content.cloneNode(true);
export const label = (row) =>
  [...row.childNodes]
    .filter((node) => node.nodeType === Node.TEXT_NODE)
    .map((node) => node.textContent)
    .join('')
    .trim();
export function announce(value) {
  $('#menus-status').textContent = value;
}
export function boundary(action, detail = {}) {
  document.dispatchEvent(
    new CustomEvent('prototype:boundary', {
      detail: { board: 'W1201/W1202', action, target: state.id, ...detail },
    }),
  );
  announce(action);
}
export function icon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  for (const [key, value] of Object.entries({
    width: 16,
    height: 16,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: '#C8CBD0',
    'stroke-width': 1.9,
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
    'aria-hidden': true,
  }))
    svg.setAttribute(key, value);
  const use = document.createElementNS(svg.namespaceURI, 'use');
  use.setAttribute('href', `#i-${name}`);
  svg.append(use);
  return svg;
}
