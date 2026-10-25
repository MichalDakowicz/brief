import {
  state,
  kinds,
  find,
  active,
  html,
  icon,
  update,
  subscribe,
  openBrief,
  boundary,
  stepSort,
  confirmDrop,
} from './inbox-state.js';
export function initInboxList(filing, context) {
  const list = document.querySelector('#inbox-list'),
    picked = new Set();
  let focusId = 'auth',
    anchor;
  function row(item) {
    return `<div class="br ${picked.has(item.id) ? 'picked' : ''} ${item.fresh ? 'fresh' : ''}" role="option" aria-selected="${picked.has(item.id)}" aria-label="${html(item.title)}" tabindex="${focusId === item.id ? 0 : -1}" data-inbox-row="${item.id}"><span class="g">${icon('k-' + item.kind)}<button class="pick-box" tabindex="-1" aria-label="Pick ${html(item.title)}">${picked.has(item.id) ? icon('check', 12) : ''}</button></span><span class="tx"><span class="t">${html(item.title)}</span><span class="m">${html(item.meta)}</span></span><span class="inbox-actions"><span class="hover-actions"><button data-open aria-label="Open ${html(item.title)}" tabindex="-1">${icon('ext', 14)}</button><button data-more aria-label="More ${html(item.title)}" tabindex="-1">${icon('more', 15)}</button></span><button class="file-pill" data-file="${item.id}">${icon('fileto', 15)}file</button></span></div>`;
  }
  function render() {
    const focused = document.activeElement.closest('[data-inbox-row]')?.dataset.inboxRow,
      previous = new Map(
        [...list.querySelectorAll('[data-inbox-row]')].map((node) => [
          node.dataset.inboxRow,
          node.getBoundingClientRect(),
        ]),
      );
    for (const id of picked)
      if (id === 'auth' ? !state.needs : !active().some((row) => row.id === id)) picked.delete(id);
    const rows = active().sort((a, b) =>
      state.sort === 'oldest first' ? b.order - a.order : a.order - b.order,
    );
    if (focusId !== 'auth' && !rows.some((row) => row.id === focusId)) focusId = rows[0]?.id;
    if (focusId === 'auth' && !state.needs) focusId = rows[0]?.id;
    document.querySelector('#inbox-count').textContent = rows.length + Number(state.needs);
    document.querySelector('#sort-inbox').textContent = state.sort;
    list.innerHTML =
      (state.needs
        ? `<section aria-label="needs you"><div class="sh amber">${icon('fail', 15)}needs you <span>1</span></div><div role="listbox" aria-label="Needs you briefs"><div class="br need-row ${picked.has('auth') ? 'picked' : ''}" role="option" tabindex="${focusId === 'auth' ? 0 : -1}" aria-selected="${picked.has('auth')}" data-inbox-row="auth"><span class="g">${icon('k-question')}</span><span class="tx"><span class="t">which auth provider?</span><span class="m">brief</span><span class="ask">claude asks: which provider should sign-in support first? i can wire one now and the other later.</span><button class="choices" data-answer>${icon('v-state', 14)}4 choices ${icon('chev', 13)}</button></span></div></div></section>`
        : '') +
      (rows.length
        ? `<section aria-label="to brief"><div class="sh">${icon('today', 15)}to brief <span>${rows.length}</span></div><div role="listbox" aria-label="To brief">${(state.sort ===
          'by type'
            ? kinds
            : state.sort === 'oldest first'
              ? ['mon 12 oct', 'yesterday', 'today']
              : ['today', 'yesterday', 'mon 12 oct']
          )
            .map((group) => {
              const entries = rows.filter((row) =>
                state.sort === 'by type' ? row.kind === group : row.day === group,
              );
              return entries.length
                ? `<h3>${group}${state.sort === 'by type' ? ' <span>' + entries.length + '</span>' : ''}</h3>${entries.map(row).join('')}`
                : '';
            })
            .join('')}</div></section>`
        : '');
    document.querySelector('#inbox-empty').hidden = !!rows.length || state.needs;
    document.querySelector('#needs-dot').hidden = !state.needs;
    const full =
      document.body.dataset.motion === 'full' ||
      (document.body.dataset.motion !== 'reduced' &&
        !matchMedia('(prefers-reduced-motion:reduce)').matches);
    if (full)
      list.querySelectorAll('[data-inbox-row]').forEach((node) => {
        const before = previous.get(node.dataset.inboxRow),
          after = node.getBoundingClientRect();
        if (before && before.top !== after.top)
          node.animate(
            [{ transform: `translateY(${before.top - after.top}px)` }, { transform: 'none' }],
            { duration: 200, easing: 'ease-out' },
          );
      });
    if (focused)
      list.querySelector(`[data-inbox-row="${focused}"]`)?.focus({ preventScroll: true });
    const bar = document.querySelector('#inbox-selection');
    bar.hidden = !picked.size;
    bar.querySelector('span').textContent = picked.size;
    document.body.classList.toggle('wide-inbox', state.wide);
  }
  function select(id, range = false) {
    if (range && anchor) {
      const rows = [...list.querySelectorAll('[data-inbox-row]')].map(
          (node) => node.dataset.inboxRow,
        ),
        edges = [rows.indexOf(anchor), rows.indexOf(id)].sort((a, b) => a - b);
      rows.slice(edges[0], edges[1] + 1).forEach((key) => picked.add(key));
    } else {
      picked.has(id) ? picked.delete(id) : picked.add(id);
      anchor = id;
    }
    render();
  }
  list.addEventListener('focusin', (event) => {
    const row = event.target.closest('[data-inbox-row]');
    if (row) {
      focusId = row.dataset.inboxRow;
      list
        .querySelectorAll('[data-inbox-row]')
        .forEach((node) => (node.tabIndex = node === row ? 0 : -1));
    }
  });
  list.addEventListener('click', (event) => {
    const row = event.target.closest('[data-inbox-row]');
    if (!row) return;
    const id = row.dataset.inboxRow;
    if (event.target.closest('.pick-box') || event.shiftKey) return select(id, event.shiftKey);
    if (event.target.closest('[data-file]'))
      return filing.open([id], event.target.closest('button'));
    if (event.target.closest('[data-answer]')) return boundary('answer brief', { id });
    if (event.target.closest('[data-more]')) return context(id, row);
    openBrief(id, event.ctrlKey || event.metaKey ? 'tab' : 'here');
  });
  list.addEventListener('contextmenu', (event) => {
    const row = event.target.closest('[data-inbox-row]');
    if (row) {
      event.preventDefault();
      context(row.dataset.inboxRow, row, event);
    }
  });
  list.addEventListener('auxclick', (event) => {
    const row = event.target.closest('[data-inbox-row]');
    if (row && event.button === 1) {
      event.preventDefault();
      openBrief(row.dataset.inboxRow, 'tab');
    }
  });
  list.addEventListener('keydown', (event) => {
    const row = event.target.closest('[data-inbox-row]');
    if (!row || event.target.closest('[data-answer]')) return;
    const id = row.dataset.inboxRow,
      rows = [...list.querySelectorAll('[data-inbox-row]')],
      index = rows.indexOf(row);
    if (['ArrowUp', 'ArrowDown'].includes(event.key)) {
      event.preventDefault();
      const next = rows[(index + (event.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length];
      if (event.shiftKey) {
        anchor ||= id;
        select(next.dataset.inboxRow, true);
      }
      list.querySelector(`[data-inbox-row="${next.dataset.inboxRow}"]`)?.focus();
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      openBrief(id, event.ctrlKey || event.metaKey ? 'beside' : 'here');
    }
    if (event.key.toLowerCase() === 'f') {
      event.preventDefault();
      filing.open(picked.has(id) ? [...picked] : [id], row.querySelector('[data-file]') || row);
    }
    if (event.key.toLowerCase() === 'a' && id === 'auth') {
      event.preventDefault();
      boundary('answer brief', { id });
    }
    if (event.key.toLowerCase() === 'x') {
      event.preventDefault();
      select(id);
    }
    if (event.key.toLowerCase() === 's') {
      event.preventDefault();
      stepSort();
    }
    if (event.key === 'Delete') {
      event.preventDefault();
      confirmDrop(picked.has(id) ? [...picked] : [id], row);
    }
    if (event.key === 'Escape') {
      picked.clear();
      render();
    }
    if (event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10')) {
      event.preventDefault();
      context(id, row);
    }
  });
  document.querySelector('#inbox-selection').onclick = (event) => {
    const action = event.target.closest('[data-bulk]')?.dataset.bulk;
    if (action === 'clear') {
      picked.clear();
      render();
    }
    if (action === 'file') filing.open([...picked], event.target.closest('button'));
    if (action === 'drop') confirmDrop([...picked], event.target.closest('button'));
  };
  subscribe(render);
  render();
  return picked;
}
