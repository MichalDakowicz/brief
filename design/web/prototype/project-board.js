import {
  state,
  find,
  html,
  icon,
  update,
  subscribe,
  mutate,
  openBrief,
  boundary,
  copy,
  confirmDrop,
  announce,
} from './project-state.js';
import { renderProjectRow } from './project-rows.js';
import { initBoardDrag } from './project-board-drag.js';
export const boardStates = ['needs you', 'on it', 'back', 'up next', 'done', 'parked'];
export const boardKinds = ['glitch', 'design', 'idea', 'question', 'copy', 'removal', 'research'];
export function moveBoardCards(ids, lane) {
  if (state.boardAxis !== 'kinds' && ['needs you', 'back'].includes(lane)) {
    announce('agents move these');
    return;
  }
  mutate(
    state.boardAxis === 'kinds'
      ? 'kind set to ' + lane
      : lane === 'on it'
        ? "you're on it"
        : 'marked ' + lane,
    () => {
      const moved = state.rows
        .filter((row) => ids.includes(row.id))
        .map((row) =>
          state.boardAxis === 'kinds'
            ? { ...row, kind: lane, fresh: true }
            : {
                ...row,
                status: lane,
                user: lane === 'on it',
                meta: lane === 'on it' ? 'you · on it since now' : row.meta,
                line: null,
                fresh: true,
              },
        );
      state.rows = [...moved, ...state.rows.filter((row) => !ids.includes(row.id))];
    },
  );
  setTimeout(() => {
    state.rows.forEach((row) => {
      if (ids.includes(row.id)) row.fresh = false;
    });
    update();
  }, 1200);
}
export function initBoard(menus) {
  const board = document.querySelector('#project-board'),
    picked = new Set();
  let focusId = 'auth';
  state.boardAxis ||= 'states';
  state.boardFolded ||= [];
  if (!state.boardFixtures) {
    state.boardFixtures = true;
    state.rows.push(
      ...[
        ['login-done', 'login button crashes on tap', 'glitch', 'done', 'claude · 2d'],
        ['empty-done', 'empty states on the shelf', 'design', 'done', 'codex · 3d'],
        ['offline-done', 'error copy for offline drops', 'copy', 'done', '4d'],
        ['watch-parked', 'a widget for the watch', 'idea', 'parked', '2w'],
        ['sync-parked', 'local-first sync engines', 'research', 'parked', '3w'],
      ].map(([id, title, kind, status, meta]) => ({
        id,
        title,
        kind,
        status,
        meta,
        notes: [],
        reference: true,
      })),
    );
  }
  function lanes() {
    return state.boardAxis === 'kinds' ? boardKinds : boardStates;
  }
  function laneRows(name) {
    return state.rows.filter((row) =>
      state.boardAxis === 'kinds'
        ? row.kind === name && !['done', 'parked', 'archive'].includes(row.status)
        : row.status === name,
    );
  }
  function render() {
    document.body.classList.toggle('board-view', state.view === 'board');
    board.hidden = state.view !== 'board';
    document.querySelector('#board-head').hidden = state.view !== 'board';
    if (state.view !== 'board') return;
    const focused = document.activeElement.closest('[data-card]')?.dataset.card,
      scroll = board.scrollLeft,
      scrolls = new Map(
        [...board.querySelectorAll('[data-lane]')].map((node) => [
          node.dataset.lane,
          node.querySelector('.lane-cards')?.scrollTop || 0,
        ]),
      );
    for (const id of picked) if (!find(id) || find(id).status === 'archive') picked.delete(id);
    const axis = state.boardAxis;
    board.innerHTML = lanes()
      .map((name, index) => {
        const rows = laneRows(name),
          folded = state.boardFolded.includes(axis + ':' + name),
          count =
            axis === 'states' && name === 'done'
              ? 9 + rows.length
              : axis === 'states' && name === 'parked'
                ? rows.length
                : rows.length;
        return `<section class="board-lane${folded ? ' lane-folded' : ''}${name === 'needs you' ? ' lane-amber' : ''}" data-lane="${name}" aria-label="${name}"><header><span>${icon(axis === 'kinds' ? 'k-' + name : ['fail', 'arcs', 'back', 'circle', 'check', 'park'][index], 15)}</span><b>${name}</b><span class="lane-count">${count}</span><button data-fold="${name}" aria-label="${folded ? 'Unfold' : 'Fold'} ${name}" aria-expanded="${!folded}">${icon(folded ? 'chev' : 'more', 15)}</button></header>${
          folded
            ? ''
            : `<div class="lane-cards" role="listbox" aria-label="${name} cards" aria-multiselectable="true">${rows
                .map((item) =>
                  renderProjectRow(item, picked, focusId)
                    .replaceAll('data-row=', 'data-card=')
                    .replace(
                      '</div>',
                      axis === 'kinds'
                        ? '<span class="card-state">' + html(item.status) + '</span></div>'
                        : '</div>',
                    ),
                )
                .join(
                  '',
                )}${!rows.length ? '<div class="lane-empty">nothing here</div>' : ''}</div>${axis === 'states' && name === 'done' ? '<div class="lane-foot">9 more · newest first</div>' : ''}`
        }</section>`;
      })
      .join('');
    board.scrollLeft = scroll;
    board.querySelectorAll('[data-lane]').forEach((node) => {
      const cards = node.querySelector('.lane-cards');
      if (cards) cards.scrollTop = scrolls.get(node.dataset.lane) || 0;
    });
    if (focused)
      board.querySelector(`[data-card="${CSS.escape(focused)}"]`)?.focus({ preventScroll: true });
    if (!board.querySelector('[data-card][tabindex="0"]'))
      board.querySelector('[data-card]')?.setAttribute('tabindex', '0');
    document
      .querySelectorAll('[data-board-axis]')
      .forEach((button) =>
        button.setAttribute('aria-pressed', String(button.dataset.boardAxis === axis)),
      );
    const bar = document.querySelector('#project-selection');
    bar.hidden = !picked.size;
    bar.querySelector('span').textContent = picked.size + ' picked';
  }
  function select(id) {
    picked.has(id) ? picked.delete(id) : picked.add(id);
    render();
  }
  board.addEventListener('focusin', (event) => {
    const card = event.target.closest('[data-card]');
    if (card) {
      focusId = card.dataset.card;
      board
        .querySelectorAll('[data-card]')
        .forEach((node) => (node.tabIndex = node === card ? 0 : -1));
    }
  });
  board.addEventListener('click', (event) => {
    const fold = event.target.closest('[data-fold]');
    if (fold) {
      const key = state.boardAxis + ':' + fold.dataset.fold;
      update({
        boardFolded: state.boardFolded.includes(key)
          ? state.boardFolded.filter((value) => value !== key)
          : [...state.boardFolded, key],
      });
      return;
    }
    const card = event.target.closest('[data-card]');
    if (!card) return;
    const id = card.dataset.card;
    if (event.ctrlKey || event.metaKey || event.target.closest('.row-pick')) return select(id);
    if (event.target.closest('[data-state]'))
      return menus.status([id], event.target.closest('button'));
    if (event.target.closest('[data-more]'))
      return menus.context(id, event.target.closest('button'));
    if (event.target.closest('[data-agent]')) return boundary('new chat tab', { ids: [id] });
    if (event.target.closest('[data-choices]')) return boundary('answer brief', { id });
    if (event.target.closest('[data-debrief]')) return boundary('open debrief', { id });
    openBrief(id);
  });
  board.addEventListener('contextmenu', (event) => {
    const card = event.target.closest('[data-card]');
    if (card) {
      event.preventDefault();
      menus.context(card.dataset.card, card, event);
    }
  });
  board.addEventListener('keydown', (event) => {
    const card = event.target.closest('[data-card]');
    if (!card) return;
    const id = card.dataset.card,
      lane = card.closest('[data-lane]'),
      names = lanes(),
      laneIndex = names.indexOf(lane.dataset.lane);
    if (event.key.startsWith('Arrow')) {
      event.preventDefault();
      const horizontal = ['ArrowLeft', 'ArrowRight'].includes(event.key),
        direction = ['ArrowRight', 'ArrowDown'].includes(event.key) ? 1 : -1;
      if (event.altKey) {
        if (horizontal) {
          const target = names[laneIndex + direction];
          if (target) moveBoardCards(picked.has(id) ? [...picked] : [id], target);
        } else {
          const rows = laneRows(lane.dataset.lane),
            index = rows.findIndex((row) => row.id === id),
            other = rows[index + direction];
          if (other)
            mutate('moved ' + find(id).title, () => {
              const a = state.rows.indexOf(find(id)),
                b = state.rows.indexOf(other);
              [state.rows[a], state.rows[b]] = [state.rows[b], state.rows[a]];
            });
        }
        return;
      }
      const cards = [...lane.querySelectorAll('[data-card]')],
        index = cards.indexOf(card),
        target = horizontal
          ? board
              .querySelectorAll('[data-lane]')
              [laneIndex + direction]?.querySelector('[data-card]')
          : cards[index + direction];
      target?.focus();
      target?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
    if (event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10')) {
      event.preventDefault();
      menus.context(id, card);
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      openBrief(id, event.ctrlKey || event.metaKey ? 'beside' : 'here');
    }
    if (event.key.toLowerCase() === 'x') {
      event.preventDefault();
      select(id);
    }
    if (event.key === 'Escape') {
      picked.clear();
      render();
    }
    if (event.key.toLowerCase() === 's') {
      event.preventDefault();
      menus.status(picked.has(id) ? [...picked] : [id], card);
    }
    if (event.key === 'Delete') {
      event.preventDefault();
      confirmDrop(picked.has(id) ? [...picked] : [id], card);
    }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'c') {
      event.preventDefault();
      copy(picked.has(id) ? [...picked] : [id]);
    }
  });
  document
    .querySelectorAll('[data-board-axis]')
    .forEach((button) => (button.onclick = () => update({ boardAxis: button.dataset.boardAxis })));
  document.querySelector('#board-view-picker').onclick = (event) =>
    menus.views(event.currentTarget);
  document.querySelector('#board-figures').onclick = () => update({ figures: !state.figures });
  document.querySelector('#board-copy').onclick = () =>
    document.querySelector('#copy-project').click();
  document.querySelector('#board-more').onclick = () =>
    document.querySelector('#more-project').click();
  document.querySelector('#project-selection').addEventListener('click', (event) => {
    if (state.view !== 'board') return;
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
  initBoardDrag(board, picked);
  subscribe(render);
  render();
}
