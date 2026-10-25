import { enhance, remember, restore, savedVariant, summaries } from './settings-controls.js';
import { wireEditors } from './settings-editors.js';
import { showDialog, simulate } from './settings-actions.js';
import { wireActions } from './settings-events.js';

export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
export const text = (node) => node?.textContent.trim() || '';
export const names = {
  account: 'account',
  language: 'language',
  dump: 'dump',
  display: 'display',
  notifications: 'notifications',
  keyboard: 'keyboard',
  agents: 'agents',
  questions: 'questions',
  replies: 'replies and debriefs',
  finishing: 'finishing',
  branches: 'branches and commits',
  rules: 'recipes and rules',
  devices: 'devices and pairing',
  night: 'night shift',
  usage: 'usage and accounts',
  recipe: 'glitch',
  digest: 'a digest',
};
export const state = { page: '', variant: '', trigger: null, simulation: 'online' };
const cache = new Map();
export async function fixture(name) {
  if (!cache.has(name)) {
    const response = await fetch(`settings-${name}.html`);
    if (!response.ok) throw new Error(`Missing settings fixture: ${name}`);
    cache.set(name, await response.text());
  }
  return cache.get(name);
}
export function announce(message) {
  $('#settings-status').textContent = message;
}
export function toast(message) {
  $('#settings-toast').textContent = message;
  $('#settings-toast').hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => {
    $('#settings-toast').hidden = true;
  }, 6000);
  announce(message);
}
export function boundary(action) {
  document.dispatchEvent(new CustomEvent('prototype:navigate', { detail: { action, source: 'settings' } }));
  announce(action);
}
export async function open(page, variant = page, { focus = false, save = true } = {}) {
  if (state.page && save && !['token', 'password', 'blocked', 'night-unpaired'].includes(state.variant))
    remember(state.page);
  if (variant === page) variant = savedVariant(page);
  state.page = page;
  state.variant = variant;
  $('#settings-content').innerHTML = await fixture(variant);
  $('#settings-scroll').scrollTop = 0;
  $('#settings-title').textContent = `settings · ${names[page]}`;
  $('#settings-crumb').textContent = `settings › ${names[page]}`;
  document.title = `settings · ${names[page]} · brief`;
  $$('.sl9w [data-page]').forEach((node) => {
    const selected = node.dataset.page === page;
    node.classList.toggle('on', selected);
    node.setAttribute('aria-current', selected ? 'page' : 'false');
  });
  history.replaceState(null, '', `#${page}`);
  enhance($('#settings-content'));
  if (!['blocked', 'night-unpaired'].includes(variant)) restore(page);
  wireEditors();
  $$('#settings-content .hit9').forEach((node) => node.classList.remove('hit9'));
  if (focus) $('.phd9').focus();
}
export async function dialogFixture(name) {
  await showDialog(await fixture(name));
}
function buildSearch() {
  const field = document.createElement('input');
  field.placeholder = 'find a setting';
  field.setAttribute('aria-label', 'Find a setting');
  $('.lq9').replaceChildren(field);
  let hits = [],
    active = 0,
    revision = 0;
  field.addEventListener('input', async () => {
    const current = ++revision,
      query = field.value.trim().toLowerCase();
    if (!query) {
      $('#settings-results').hidden = true;
      return;
    }
    const results = await Promise.all(
      Object.keys(names).map(async (page) => {
        const doc = new DOMParser().parseFromString(await fixture(page), 'text/html');
        return $$('.r9, .lc9', doc)
          .map((node) => ({
            page,
            label: text($('b', node)),
            detail: text(node),
          }))
          .filter((hit) => hit.detail.toLowerCase().includes(query));
      }),
    );
    if (current !== revision) return;
    hits = results.flat();
    active = 0;
    $('#settings-results').replaceChildren(
      ...hits.map((hit, index) => {
        const button = document.createElement('button');
        button.textContent = `${hit.label} · ${names[hit.page]}`;
        button.onclick = () => choose(index);
        return button;
      }),
    );
    $('#settings-results').hidden = false;
    if (!hits.length) $('#settings-results').textContent = 'no settings found';
    announce(`${hits.length} settings found`);
  });
  async function choose(index, beside = false) {
    const hit = hits[index];
    if (!hit) return;
    $('#settings-results').hidden = true;
    if (beside) return boundary(`open beside · ${names[hit.page]} · ${hit.label}`);
    await open(hit.page);
    const row = $$('.r9, .lc9').find((node) => text($('b', node)) === hit.label);
    row?.classList.add('hit9');
    row?.scrollIntoView({ block: 'center' });
    row?.setAttribute('tabindex', '-1');
    row?.focus();
  }
  field.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      field.value = '';
      $('#settings-results').hidden = true;
      field.blur();
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      active = (active + (event.key === 'ArrowDown' ? 1 : -1) + hits.length) % hits.length;
      $$('#settings-results button').forEach((node, i) => node.classList.toggle('on', i === active));
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      choose(active, event.ctrlKey);
    }
  });
}
async function init() {
  const [icons, rail, sidebar, tabs] = await Promise.all(['icons', 'rail', 'sidebar', 'tabs'].map(fixture));
  $('#settings-icons').innerHTML = icons;
  $('#settings-rail').innerHTML = rail;
  $('#settings-sidebar').innerHTML = sidebar;
  summaries();
  $('#settings-tabs').innerHTML = tabs;
  $('.wst .tab > span').id = 'settings-title';
  $('.wst .x').setAttribute('aria-label', 'Close settings');
  $$('.wst .x, .wst .tools > span').forEach((node) => {
    node.tabIndex = 0;
    node.setAttribute('role', 'button');
    node.onclick = () =>
      boundary(node.classList.contains('x') ? 'close settings · W003' : 'split pane · W003');
  });
  $$('.sl9w .li9, .sl9w .ly9').forEach((node) => {
    const label = node.classList.contains('ly9') ? 'account' : text($('.lb', node));
    const page = Object.keys(names).find((key) => names[key] === label);
    node.setAttribute('role', 'link');
    node.tabIndex = 0;
    node.dataset.page = page || 'keys';
    node.addEventListener('click', (event) => {
      if (!page) return boundary('keys settings');
      if (event.ctrlKey || event.metaKey) {
        window.open(`W901-settings.html#${page}`, '_blank', 'noopener');
      } else if (event.shiftKey) boundary(`open beside · ${label}`);
      else {
        open(page, page, { focus: true });
        document.body.classList.remove('show-list');
      }
    });
    node.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        node.click();
      }
    });
  });
  summaries();
  buildSearch();
  $('.so9').tabIndex = 0;
  $('.so9').setAttribute('role', 'button');
  wireActions();
  $('#settings-simulation').addEventListener('change', (event) => simulate(event.target.value));
  $('#settings-crumb').onclick = () => document.body.classList.toggle('show-list');
  document.addEventListener('keydown', (event) => {
    const bare = document.documentElement.dataset.bare !== 'off';
    if (
      event.key === '/' &&
      (bare || event.altKey) &&
      !event.target.matches('input, textarea, [contenteditable]')
    ) {
      event.preventDefault();
      document.body.classList.add('show-list');
      $('.lq9 input').focus();
    }
    if (event.ctrlKey && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      document.body.classList.add('show-list');
      $('.lq9 input').focus();
    }
  });
  const defaults = { W902: 'display', W903: 'questions', W904: 'branches', W905: 'finishing' };
  document.documentElement.dataset.motion = localStorage.getItem('brief.w001.motion') || 'system';
  const page =
    location.hash.slice(1) || defaults[location.pathname.split('/').pop().slice(0, 4)] || 'account';
  await open(names[page] ? page : 'account');
}
init().catch((error) => {
  announce(error.message);
  console.error(error);
});
