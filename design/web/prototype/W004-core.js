export const rows = [
  {
    id: 'auth',
    title: 'which auth provider?',
    kind: 'question',
    project: 'brief',
    state: 'needs you',
    meta: 'claude asks · 4 choices',
  },
  {
    id: 'redirect',
    title: 'fix the redirect loop',
    kind: 'glitch',
    project: 'brief',
    state: 'on it',
    meta: 'claude · 2m',
  },
  {
    id: 'rail',
    title: 'rail icons at 20 px',
    kind: 'idea',
    project: 'brief',
    state: 'on it',
    meta: 'codex · 14m',
  },
  {
    id: 'share',
    title: 'share sheet loses the kind',
    kind: 'glitch',
    project: 'brief',
    state: 'back',
    meta: 'back 5m ago · debrief',
  },
];
export const state = {
  selected: new Set(),
  anchor: null,
  shelf: 'apps',
  view: 'state',
  context: 'redirect',
};
export const list = document.querySelector('#rows');
export const bar = document.querySelector('#selection-bar');
export const status = document.querySelector('#status');
export function icon(name, size = 16) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><use href="#i-${name}"></use></svg>`;
}
export function emit(action, detail = {}) {
  status.textContent = action;
  document.dispatchEvent(new CustomEvent('prototype:navigate', { detail: { action, ...detail } }));
}
export function render() {
  const focus = document.activeElement?.closest('[data-row]')?.dataset.row;
  const focusWasMore = document.activeElement?.classList.contains('more');
  list.innerHTML = rows
    .filter((row) => !row.archived)
    .map(
      (row) =>
        `<article class="entry${state.selected.has(row.id) ? ' picked' : ''}" data-row="${row.id}"><button class="entry-main" aria-pressed="${state.selected.has(row.id)}" aria-label="${row.title}">${icon('k-' + row.kind, 18)}<span class="entry-copy"><b>${row.title}</b><span class="mono">${row.project} · ${row.state} · ${row.meta}</span></span></button><button class="more" aria-label="More: ${row.title}" aria-haspopup="menu">${icon('more', 18)}</button></article>`,
    )
    .join('');
  bar.hidden = !state.selected.size;
  bar.innerHTML = `<button class="picked-count" data-bulk="clear" aria-label="let go">${icon('x', 14)}${state.selected.size}</button><span class="spacer"></span>${[
    ['agent', 'send to agent', 'desk'],
    ['state', 'set state', 'state'],
    ['move', 'move', 'move'],
    ['copy', 'copy', 'copyi'],
    ['drop', 'drop', 'bin'],
  ]
    .map(
      ([action, label, image]) =>
        `<button class="bulk ${action}" data-bulk="${action}" aria-label="${label}" title="${label}">${icon(image, 18)}</button>`,
    )
    .join('')}<span class="selection-hint"><kbd>esc</kbd> lets go</span>`;
  if (focus)
    list
      .querySelector(`[data-row="${focus}"] ${focusWasMore ? '.more' : '.entry-main'}`)
      ?.focus({ preventScroll: true });
}
export function pick(id, event) {
  const visible = rows.filter((row) => !row.archived).map((row) => row.id);
  if (event.shiftKey && state.anchor && visible.includes(state.anchor)) {
    const bounds = [visible.indexOf(state.anchor), visible.indexOf(id)].sort((a, b) => a - b);
    if (!event.ctrlKey && !event.metaKey) state.selected.clear();
    visible.slice(bounds[0], bounds[1] + 1).forEach((key) => state.selected.add(key));
  } else {
    if (state.selected.has(id)) state.selected.delete(id);
    else state.selected.add(id);
    state.anchor = id;
  }
  render();
  status.textContent = `${state.selected.size} picked`;
}
try {
  document.body.dataset.motion = localStorage.getItem('brief.w001.motion') || 'system';
} catch {
  /* Follow system preference without storage. */
}
