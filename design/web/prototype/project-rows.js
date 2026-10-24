export function renderProjectRow(item, picked = new Set(), focusId) {
  return `<div class="br${picked.has(item.id) ? ' picked' : ''}${item.fresh ? ' fresh' : ''}" role="option" tabindex="${focusId === item.id ? 0 : -1}" aria-selected="${picked.has(item.id)}" aria-label="${html(item.title)}, ${item.status}" data-row="${item.id}">${item.status === 'up next' ? `<button class="grip" data-grip="${item.id}" tabindex="-1" aria-label="Move ${html(item.title)}" title="move · alt ↑ ↓">${icon('grip', 16)}</button>` : ''}<span class="g">${icon('k-' + item.kind, 18)}<button class="row-pick" tabindex="-1" aria-label="Pick ${html(item.title)}">${picked.has(item.id) ? icon('check', 13) : ''}</button></span><span class="tx"><span class="t">${html(item.title)}</span>${item.status === 'needs you' ? `<span class="ask">${html(item.line)}</span><button class="choices" data-choices="${item.id}">${icon('v-state', 14)}4 choices ${icon('chev', 13)}</button>` : `<span class="m">${html(item.meta || '')}</span>${item.status === 'on it' && !item.user && item.line ? `<span class="tail">› ${html(item.line)}</span>` : ''}`}</span>${item.id === 'splash' ? '<span class="rt"><span class="thumb"></span></span>' : ''}${item.user ? '<span class="user-avatar" title="you">m</span>' : ''}${item.status === 'back' ? '<button class="debrief" data-debrief="true">debrief</button>' : ''}<span class="row-actions"><button data-agent="true" tabindex="-1" aria-label="Send to agent: ${html(item.title)}">${icon('chats', 16)}</button><button data-state="true" tabindex="-1" aria-label="Set state: ${html(item.title)}">${icon('state', 16)}</button><button data-more="true" tabindex="-1" aria-label="More: ${html(item.title)}">${icon('more', 16)}</button></span>${item.status === 'on it' && !item.user ? '<span class="progress"><i></i></span>' : ''}</div>`;
}

import {
  state,
  find,
  kinds,
  html,
  icon,
  update,
  subscribe,
  reorder,
  openBrief,
  boundary,
  confirmDrop,
  copy,
} from './project-state.js';
const states = ['needs you', 'on it', 'back', 'up next'],
  images = ['fail', 'arcs', 'back', 'circle'];
export function initRows(menus) {
  const list = document.querySelector('#project-list'),
    picked = new Set();
  let focusId = 'auth',
    anchor;
  function render() {
    if (state.view === 'board') return;
    const previous = new Map(
      [...list.querySelectorAll('[data-row]')].map((node) => [
        node.dataset.row,
        node.getBoundingClientRect(),
      ]),
    );
    const focused = document.activeElement.closest('[data-row]')?.dataset.row;
    for (const id of picked) if (!find(id) || !states.includes(find(id).status)) picked.delete(id);
    const rows = state.rows.filter((row) => states.includes(row.status));
    if (!rows.some((row) => row.id === focusId)) focusId = rows[0]?.id;
    const groups = state.view === 'state' ? states : state.view === 'kind' ? kinds : ['stream'];
    list.innerHTML = groups
      .map((name, index) => {
        const items = rows.filter((row) =>
          state.view === 'state'
            ? row.status === name
            : state.view === 'kind'
              ? row.kind === name
              : true,
        );
        if (!items.length && state.view !== 'state') return '';
        const folded = state.folded.includes(state.view + ':' + name);
        return `<section aria-label="${name}"><button class="sh ${name === 'needs you' ? 'amber' : ''}" data-section="${name}" aria-expanded="${!folded}">${icon(state.view === 'state' ? images[index] : state.view === 'kind' ? 'k-' + name : 'v-stream', 15)}${name}<span class="count">${items.length}</span><span class="spacer"></span>${icon(folded ? 'chev' : 'chevd', 15)}</button><div role="listbox" aria-label="${name} briefs" aria-multiselectable="true" ${folded ? 'hidden' : ''}>${items.map((item) => renderProjectRow(item, picked, focusId)).join('')}</div></section>`;
      })
      .join('');
    document.querySelector('#finished-counts').textContent =
      `done ${(state.boardFixtures ? 9 : 12) + state.rows.filter((row) => row.status === 'done').length} · parked ${(state.boardFixtures ? 0 : 2) + state.rows.filter((row) => row.status === 'parked').length} · archive ${5 + state.rows.filter((row) => row.status === 'archive').length}`;
    const full =
      document.body.dataset.motion === 'full' ||
      (document.body.dataset.motion !== 'reduced' &&
        !matchMedia('(prefers-reduced-motion:reduce)').matches);
    if (full)
      list.querySelectorAll('[data-row]').forEach((node) => {
        const before = previous.get(node.dataset.row),
          after = node.getBoundingClientRect();
        if (before && before.top !== after.top)
          node.animate(
            [{ transform: `translateY(${before.top - after.top}px)` }, { transform: 'none' }],
            { duration: 200, easing: 'ease-out' },
          );
      });
    if (focused)
      (
        list.querySelector(`[data-row="${CSS.escape(focused)}"]`) ||
        list.querySelector('[data-row]')
      )?.focus({ preventScroll: true });
    const toolbar = document.querySelector('#project-selection');
    toolbar.hidden = !picked.size;
    toolbar.querySelector('span').textContent = picked.size + ' picked';
  }
  function select(id, range = false) {
    if (range && anchor) {
      const rows = [...list.querySelectorAll('[data-row]')].map((node) => node.dataset.row),
        edges = [rows.indexOf(anchor), rows.indexOf(id)].sort((a, b) => a - b);
      rows.slice(edges[0], edges[1] + 1).forEach((key) => picked.add(key));
    } else {
      picked.has(id) ? picked.delete(id) : picked.add(id);
      anchor = id;
    }
    render();
  }
  list.addEventListener('focusin', (event) => {
    const node = event.target.closest('[data-row]');
    if (node) {
      focusId = node.dataset.row;
      list.querySelectorAll('[data-row]').forEach((row) => (row.tabIndex = row === node ? 0 : -1));
    }
  });
  list.addEventListener('click', (event) => {
    const section = event.target.closest('[data-section]');
    if (section) {
      const key = state.view + ':' + section.dataset.section;
      update({
        folded: state.folded.includes(key)
          ? state.folded.filter((value) => value !== key)
          : [...state.folded, key],
      });
      return;
    }
    const node = event.target.closest('[data-row]');
    if (!node) return;
    const id = node.dataset.row;
    if (event.target.closest('[data-choices]')) return boundary('answer brief', { id });
    if (event.target.closest('[data-debrief]')) return boundary('open debrief', { id });
    if (event.target.closest('[data-agent]')) return boundary('new chat tab', { ids: [id] });
    if (event.target.closest('[data-state]'))
      return menus.status([id], event.target.closest('button'));
    if (event.target.closest('[data-more]'))
      return menus.context(id, event.target.closest('button'));
    if (event.target.closest('.row-pick') || event.shiftKey) return select(id, event.shiftKey);
    if (!event.target.closest('.grip'))
      openBrief(id, event.ctrlKey || event.metaKey ? 'tab' : 'here');
  });
  list.addEventListener('contextmenu', (event) => {
    const node = event.target.closest('[data-row]');
    if (node) {
      event.preventDefault();
      menus.context(node.dataset.row, node, event);
    }
  });
  list.addEventListener('auxclick', (event) => {
    const node = event.target.closest('[data-row]');
    if (node && event.button === 1) {
      event.preventDefault();
      openBrief(node.dataset.row, 'tab');
    }
  });
  list.addEventListener('keydown', (event) => {
    const node = event.target.closest('[data-row]');
    if (!node) return;
    const id = node.dataset.row,
      rows = [...list.querySelectorAll('[data-row]')].filter((row) => row.getClientRects().length),
      index = rows.indexOf(node);
    if (['ArrowUp', 'ArrowDown'].includes(event.key)) {
      event.preventDefault();
      const direction = event.key === 'ArrowDown' ? 1 : -1;
      if (event.altKey) return reorder(id, direction);
      const next = rows[(index + direction + rows.length) % rows.length];
      if (event.shiftKey) {
        anchor ||= id;
        select(next.dataset.row, true);
      }
      list.querySelector(`[data-row="${CSS.escape(next.dataset.row)}"]`)?.focus();
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      openBrief(id, event.ctrlKey || event.metaKey ? 'beside' : 'here');
    }
    if (event.key.toLowerCase() === 's') {
      event.preventDefault();
      menus.status(picked.size ? [...picked] : [id], node);
    }
    if (event.key.toLowerCase() === 'x') {
      event.preventDefault();
      select(id);
    }
    if (event.key === 'Delete') {
      event.preventDefault();
      confirmDrop(picked.size ? [...picked] : [id], node);
    }
    if (event.key === 'Escape' && picked.size) {
      event.preventDefault();
      picked.clear();
      render();
    }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'c') {
      event.preventDefault();
      copy(picked.size ? [...picked] : [id]);
    }
    if (event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10')) {
      event.preventDefault();
      menus.context(id, node);
    }
  });
  document.querySelector('#project-selection').addEventListener('click', (event) => {
    if (state.view === 'board') return;
    const action = event.target.closest('[data-bulk]')?.dataset.bulk;
    if (action === 'clear') {
      picked.clear();
      render();
    }
    if (action === 'copy') copy([...picked]);
    if (action === 'state') menus.status([...picked], event.target.closest('button'));
    if (action === 'agent') boundary('new chat tab', { ids: [...picked] });
    if (action === 'drop') confirmDrop([...picked], event.target.closest('button'));
  });
  subscribe(render);
  render();
  return { render };
}
