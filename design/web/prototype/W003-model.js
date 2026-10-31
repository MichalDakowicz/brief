const stage = document.querySelector('.stage');
const status = document.querySelector('[role="status"]');
const definitions = {
  project: { title: 'brief', icon: 'proj', kind: 'project' },
  redirect: {
    title: 'fix the redirect loop',
    icon: 'k-glitch',
    kind: 'brief',
    chat: 'redirect-chat',
  },
  'redirect-chat': {
    title: 'fix the redirect loop',
    icon: 'chats',
    kind: 'chat',
    brief: 'redirect',
  },
  rail: { title: 'rail icons at 20 px', icon: 'k-idea', kind: 'brief', chat: 'rail-chat' },
  'rail-chat': { title: 'rail icons at 20 px', icon: 'chats', kind: 'chat', brief: 'rail' },
  auth: { title: 'which auth provider?', icon: 'k-question', kind: 'brief' },
  dump: { title: 'dump', icon: 'dump', kind: 'dump' },
  preview: { title: 'localhost:3000', icon: 'eye', kind: 'preview' },
};
const state = {
  panes: [{ tabs: ['project', 'redirect', 'redirect-chat'], active: 'redirect' }],
  ratio: 0.5,
  cuts: [1 / 3, 2 / 3],
  follow: true,
  figures: true,
  figureWidth: 300,
  showTabs: true,
  activity: 'running',
};
const views = new Map();
const scrolls = new Map();
try {
  const saved = JSON.parse(localStorage.getItem('brief.w003.layout') || '{}');
  state.ratio = [0.333333, 0.5, 0.666667].includes(saved.ratio)
    ? saved.ratio
    : Math.max(0.25, Math.min(0.75, Number(saved.ratio) || 0.5));
  state.figureWidth = Math.max(260, Math.min(440, Number(saved.figureWidth) || 300));
  if (saved.split && innerWidth >= 1024)
    state.panes = [
      { tabs: ['project', 'redirect', 'auth'], active: 'project' },
      { tabs: ['redirect-chat', 'rail-chat'], active: 'redirect-chat' },
    ];
  if (
    Array.isArray(saved.cuts) &&
    saved.cuts.length === 2 &&
    saved.cuts[0] >= 0.25 &&
    saved.cuts[1] <= 0.75 &&
    saved.cuts[1] - saved.cuts[0] >= 0.15
  )
    state.cuts = saved.cuts;
  document.body.dataset.motion = localStorage.getItem('brief.w001.motion') || 'system';
} catch {
  /* Use defaults without browser storage. */
}
const requested = new URLSearchParams(location.hash.slice(1)).get('panes')?.split('+');
if (
  requested &&
  requested.length <= (innerWidth >= 1440 ? 3 : innerWidth >= 1024 ? 2 : 1) &&
  requested.every((id) => id === 'empty' || definitions[id])
) {
  state.panes = requested.map((id) => ({
    tabs: id === 'empty' ? [] : [id],
    active: id === 'empty' ? null : id,
  }));
}
function save() {
  try {
    localStorage.setItem(
      'brief.w003.layout',
      JSON.stringify({
        split: state.panes.length > 1,
        ratio: state.ratio,
        cuts: state.cuts,
        figureWidth: state.figureWidth,
      }),
    );
  } catch {
    /* Keep controls usable without storage. */
  }
}
function icon(name, size = 15, className = '') {
  return `<svg class="${className}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><use href="#i-${name}"></use></svg>`;
}
function tool(action, label, image, pane, extra = '') {
  return `<button class="tool" data-action="${action}" data-pane="${pane}" aria-label="${label}" title="${label}" ${extra}>${icon(image)}</button>`;
}
function fraction(value) {
  return Math.abs(value - 1 / 3) < 0.02
    ? '⅓'
    : Math.abs(value - 2 / 3) < 0.02
      ? '⅔'
      : Math.abs(value - 0.5) < 0.02
        ? '½'
        : `${Math.round(value * 100)}%`;
}

export { stage, status, definitions, state, views, scrolls, save, icon, tool, fraction };
