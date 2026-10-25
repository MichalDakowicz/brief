import { corpusMatches } from './search-corpus.js';

export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
export const text = (node) => node?.textContent.trim() || '';
export const state = {
  query: '',
  project: [],
  kind: [],
  status: [],
  time: '',
  clock: 'changed',
  from: [],
  before: '',
  after: '',
  sort: localStorage.getItem('brief.search.order') || 'grouped by project · best first',
  mode: 'search',
  selected: new Set(),
  ring: 0,
  anchor: 0,
  expanded: new Set(),
  exactTypo: false,
  extended: false,
  simulation: 'online',
  hidden: new Set(),
  edits: new Map(),
  follow: true,
  beside: null,
  recent: null,
};
export const fixtures = new Map();
export const sets = new Map();
export const question = 'why does the redirect loop only happen on web?';
const fixtureNames = [
  'field',
  'filters',
  'count',
  'footer',
  'footer-split',
  'footer-answer',
  'tabs',
  'rail',
  'bulk',
  'icons',
  'beside',
  'redirect',
  'recent',
  'callback',
  'solar',
  'empty',
  'empty-project',
  'waiting',
  'fuzzy',
  'messages',
  'docs',
  'question',
  'answer',
  'reading',
  'offline',
  'popover-kind',
  'popover-state',
  'popover-project',
  'popover-time',
  'popover-sort',
  'popover-from',
  'syntax',
  'suggestions',
];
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
  $('#search-status').textContent = message;
}
export function boundary(action, detail = {}) {
  document.dispatchEvent(
    new CustomEvent('prototype:navigate', { detail: { source: 'search', action, ...detail } }),
  );
  announce(action);
}
export function saveURL(push = false) {
  const params = new URLSearchParams();
  if (state.query) params.set(state.mode === 'search' ? 'q' : 'ask', state.query);
  for (const key of ['project', 'kind', 'status', 'from']) {
    if (state[key].length) params.set({ project: 'in', status: 'state' }[key] || key, state[key].join(','));
  }
  for (const key of ['time', 'before', 'after']) if (state[key]) params.set(key, state[key]);
  if (state.clock === 'made') params.set('clock', 'made');
  if (state.exactTypo) params.set('literal', '1');
  if (state.sort !== 'grouped by project · best first') params.set('sort', state.sort);
  history[push ? 'pushState' : 'replaceState']({ scroll: $('#search-results').scrollTop }, '', `?${params}`);
}
export function readURL() {
  const params = new URLSearchParams(location.search);
  state.query = params.get('q') || params.get('ask') || '';
  state.mode = params.has('ask') ? 'answer' : 'search';
  for (const key of ['project', 'kind', 'status', 'from']) {
    state[key] = (params.get({ project: 'in', status: 'state' }[key] || key) || '')
      .split(',')
      .filter(Boolean);
  }
  for (const key of ['time', 'before', 'after']) state[key] = params.get(key) || '';
  state.clock = params.get('clock') || 'changed';
  state.sort = params.get('sort') || state.sort;
  state.extended = params.has('from');
  state.exactTypo = params.has('literal');
}
export async function load() {
  await Promise.all(
    fixtureNames.map(async (name) => {
      const response = await fetch(`search-${name}.html`);
      if (!response.ok) throw new Error(`Missing search fixture: ${name}`);
      fixtures.set(name, await response.text());
    }),
  );
  for (const name of ['redirect', 'callback', 'solar', 'waiting', 'fuzzy', 'messages', 'docs', 'question']) {
    const root = fragment(name),
      records = [];
    $$('.sec2', root).forEach((group) => {
      const heading = $('.gp10', group);
      const project = text([...heading.children].find((n) => n.tagName === 'SPAN' && !n.className));
      $$('.br', group).forEach((node) => {
        const title = text($('.t', node)),
          meta = text($('.m', node));
        const glyph = $('.g use', node)?.getAttribute('href')?.replace('#i-', '') || '';
        const type =
          glyph === 'chats'
            ? 'chats'
            : glyph === 'debrief'
              ? 'debriefs'
              : name === 'docs'
                ? 'docs'
                : title === 'solar'
                  ? 'project'
                  : 'briefs';
        const kind = glyph.startsWith('k-')
          ? glyph.slice(2)
          : title.startsWith('should a shared')
            ? 'question'
            : 'glitch';
        const status =
          ['needs you', 'on it', 'up next', 'done', 'archive', 'back', 'parked', 'open'].find((s) =>
            meta.includes(s),
          ) || 'open';
        const age = meta.match(/(\d+)\s*(mo|w|d|h|m)\b/);
        const days = age ? +age[1] * { mo: 30, w: 7, d: 1, h: 1 / 24, m: 1 / 1440 }[age[2]] : 0;
        records.push({
          id: `${project}:${type}:${title}`,
          project,
          nativeProject: project,
          type,
          kind,
          status,
          days,
          title,
          content: text(node),
          html: node.outerHTML,
          heading: heading.outerHTML,
        });
      });
    });
    sets.set(name, records);
  }
  const lines = $$('.ln2 > span:first-child', fragment('beside')).map((node) => text(node));
  for (const records of sets.values())
    records.forEach((record) => {
      if (record.title === 'fix the redirect loop after google sign-in') {
        record.sourceLines = lines;
        record.content += ' ' + lines.join(' ');
      }
    });
  try {
    state.recent = JSON.parse(localStorage.getItem('brief.search.recent'));
  } catch {
    state.recent = null;
  }
}
export function sourceSet() {
  const query = queryWords().toLowerCase();
  if (!query && state.status.length) return 'waiting';
  if (state.from.length && state.from.every((type) => type === 'docs')) return 'docs';
  if (/why.*redirect/.test(query)) return 'question';
  if (/^sol/.test(query)) return 'solar';
  if (/sesion|session.*guard/.test(query) && !query.includes('"')) return 'fuzzy';
  if (/callback/.test(query)) return 'callback';
  return state.extended ? 'messages' : 'redirect';
}
export function queryWords() {
  return state.query.replace(/(?:^|\s)(?:in|kind|is|changed|made|before|after|from):[\w.-]*$/i, '').trim();
}
export function candidates() {
  let rows = sets.get(sourceSet()) || [];
  if (state.extended && sourceSet() === 'messages') {
    rows = [...rows, ...sets.get('redirect').filter((row) => !rows.some((item) => item.id === row.id))];
  }
  if (!state.query && !state.status.length)
    rows = [...new Map([...sets.values()].flat().map((row) => [row.id, row])).values()];
  const query = queryWords().toLowerCase();
  const typo = query === 'redirct' && !state.exactTypo;
  if (
    query &&
    !/^(?:redir(?:ect|ct)?|callback|sol\w*|sesion guard)$/.test(query) &&
    !/^why.*redirect/.test(query) &&
    sourceSet() !== 'docs'
  )
    rows = corpusMatches(sets, query);
  const words = (typo ? 'redirect' : query).match(/"[^"]+"|-?\S+/g) || [];
  const fixtureQuery =
    sourceSet() !== 'docs' &&
    (/^(?:redir(?:ect)?|callback|sol\w*|sesion guard)$/.test(query) || /^why.*redirect/.test(query) || typo);
  return rows.filter(
    (row) =>
      !state.hidden.has(row.id) &&
      (fixtureQuery ||
        words.every((word) => {
          if (word.startsWith('-')) return !row.content.toLowerCase().includes(word.slice(1));
          return row.content.toLowerCase().includes(word.replaceAll('"', ''));
        })),
  );
}
export function matches(row, except = '') {
  const status = state.edits.get(row.id)?.status || row.status;
  if (except !== 'project' && state.project.length && !state.project.includes(row.project)) return false;
  if (except !== 'kind' && state.kind.length && !state.kind.includes(row.kind)) return false;
  if (
    except !== 'status' &&
    state.status.length &&
    !state.status.some(
      (value) =>
        value === status ||
        (value === 'up next' && status === 'open') ||
        (value === 'settled' && ['done', 'parked', 'archive'].includes(status)),
    )
  )
    return false;
  if (except !== 'from' && state.from.length && !state.from.includes(row.type)) return false;
  if (except !== 'time') {
    const days = { today: 1, 'this week': 7, 'this month': 30, 'this year': 365 }[state.time];
    if (days && row.days > days) return false;
    for (const key of ['before', 'after']) {
      if (!state[key]) continue;
      const parts = state[key].split('.');
      const cutoff = Date.UTC(+(parts[2] || 2026), +parts[1] - 1, +parts[0]);
      const date = Date.UTC(2026, 9, 20) - row.days * 86400000;
      if (key === 'before' ? date > cutoff : date < cutoff) return false;
    }
  }
  return true;
}
export function results() {
  const rows = candidates().filter((row) => matches(row));
  if (state.sort === 'newest first') rows.sort((a, b) => a.days - b.days);
  if (state.sort === 'oldest first') rows.sort((a, b) => b.days - a.days);
  if (state.sort === 'grouped by kind') rows.sort((a, b) => a.kind.localeCompare(b.kind));
  return rows;
}
export function hasFilters() {
  return (
    state.project.length ||
    state.kind.length ||
    state.status.length ||
    state.from.length ||
    state.time ||
    state.before ||
    state.after
  );
}
export function rememberRecent() {
  if (!state.query.trim()) return;
  const item = { query: state.query, project: [...state.project] };
  state.recent ||= [
    { query: 'redirect', project: [] },
    { query: 'apk build', project: ['brief'] },
    { query: 'auth0 callback', project: [] },
    { query: 'lidar sync', project: ['lidar'] },
  ];
  state.recent = [
    item,
    ...state.recent.filter((row) => row.query !== item.query || row.project.join() !== item.project.join()),
  ].slice(0, 8);
  localStorage.setItem('brief.search.recent', JSON.stringify(state.recent));
}
