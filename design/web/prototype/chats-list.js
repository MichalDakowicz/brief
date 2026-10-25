import { rows, state, html, icon, change, listen, emit } from './chats-state.js';
export function initChatsList() {
  const nav = document.querySelector('#chats-sidebar');
  let searchOpen = false,
    focusId;
  try {
    state.hidden = localStorage.getItem('brief.w701.hidden') === 'true';
  } catch {}
  function highlight(text) {
    const q = state.search.trim();
    if (!q) return html(text);
    const i = text.toLowerCase().indexOf(q.toLowerCase());
    return i < 0
      ? html(text)
      : html(text.slice(0, i)) +
          '<mark>' +
          html(text.slice(i, i + q.length)) +
          '</mark>' +
          html(text.slice(i + q.length));
  }
  function rowHtml(row) {
    return `<div class="chat-list-row ${row.group === 'needs you' ? 'waiting-row' : ''} ${state.selected === row.id ? 'selected' : ''}" data-chat-row="${row.id}" tabindex="0" aria-label="${html([row.title, row.group, row.project, row.agent, row.meta].join(', '))}"><span class="row-glyph ${row.group === 'needs you' ? 'amber' : ''}">${icon(row.group === 'needs you' ? 'fail' : row.group === 'on it' ? 'arcs' : 'chats', 16)}</span><span class="row-copy"><span>${highlight(row.title)}</span><em class="${row.group === 'needs you' ? 'amber' : row.unread ? 'lime' : ''}">${highlight(state.offline && row.group === 'on it' ? 'paused · waiting for michu-pc' : row.meta)}</em></span><span class="row-actions">${row.unread ? '<i class="unread-dot" aria-label="Debrief not read"></i>' : ''}${row.group === 'needs you' ? `<button data-answer="${row.id}" class="answer-action">answer <kbd>a</kbd></button>` : ''}<button data-beside="${row.id}" aria-label="Open ${html(row.title)} beside">${icon('v-board', 12)}</button><button data-menu="${row.id}" aria-label="More for ${html(row.title)}">${icon('more', 14)}</button></span></div>`;
  }
  function render() {
    const focused = nav.querySelector(':focus')?.closest('[data-chat-row]')?.dataset.chatRow;
    document.body.classList.toggle('list-hidden', state.hidden);
    nav.inert = state.hidden;
    const available = rows.filter(
      (row) =>
        !row.archived &&
        (state.project === 'all projects' || row.project === state.project) &&
        (state.agent === 'all agents' || row.agent === state.agent),
    );
    let body = '';
    if (state.search) {
      let results = available.filter((row) =>
        (row.title + ' ' + row.meta).toLowerCase().includes(state.search.toLowerCase()),
      );
      if ('redirect'.includes(state.search.toLowerCase()))
        results = [
          {
            ...rows.find((row) => row.id === 'redirect'),
            meta: '“…the second check runs before the cookie…”',
          },
          {
            id: 'oauth',
            title: 'oauth callback 500',
            project: 'brief',
            agent: 'claude',
            group: 'lately',
            meta: '“…the redirect uri had a trailing slash…”',
          },
          { ...rows.find((row) => row.id === 'android'), meta: '“…same redirect as the web…”' },
        ];
      body =
        results.map(rowHtml).join('') +
        `<div class="sidebar-search-count">${results.length} chats${state.search === 'redirect' ? ' · 5 messages' : ''} · ↑ ↓ enter</div>`;
    } else
      for (const group of ['needs you', 'on it', 'lately']) {
        const groupRows = available.filter((row) => row.group === group);
        if (!groupRows.length) continue;
        body += `<section aria-label="${group}"><h2 class="sidebar-section ${group === 'needs you' ? 'amber' : ''}">${group}<span>${groupRows.length}</span>${group === 'on it' ? `<button id="chats-stop-all">${icon('stop', 11)}stop all</button>` : ''}</h2>${groupRows.map(rowHtml).join('')}</section>`;
      }
    nav.innerHTML = `<header class="sidebar-head"><b>chats</b><span>${rows.filter((r) => !r.archived).length}</span><button id="chats-search-button" aria-label="Search chats, slash">${icon('search', 16)}</button><button id="chats-hide" aria-label="Hide list, Ctrl Shift B">${icon('sidebar', 16)}</button></header>${state.offline ? '<p class="sidebar-offline">michu-pc offline 20m · runs paused</p>' : ''}<button id="chats-new">${icon('newchat', 17)}new chat<kbd>n</kbd></button><div class="sidebar-scopes"><button id="chats-project-scope">${html(state.project)}${icon('chevd', 11)}</button><button id="chats-agent-scope">${html(state.agent)}${icon('chevd', 11)}</button></div>${searchOpen ? `<div class="sidebar-search">${icon('search', 14)}<input aria-label="Search chat titles and messages" value="${html(state.search)}"><button id="chats-clear-search">esc</button></div>` : ''}<div id="chats-rows">${body}</div>`;
    nav.querySelector('#chats-new').onclick = () => emit('new');
    nav.querySelector('#chats-hide').onclick = toggle;
    nav.querySelector('#chats-search-button').onclick = openSearch;
    nav.querySelector('#chats-stop-all')?.addEventListener('click', () => emit('stop-all'));
    nav.querySelector('#chats-project-scope').onclick = (e) =>
      emit('scope', { kind: 'project', anchor: e.currentTarget });
    nav.querySelector('#chats-agent-scope').onclick = (e) =>
      emit('scope', { kind: 'agent', anchor: e.currentTarget });
    nav.querySelector('#chats-clear-search')?.addEventListener('click', clearSearch);
    const input = nav.querySelector('input');
    if (input)
      input.oninput = () => {
        const at = input.selectionStart;
        state.search = input.value;
        render();
        nav.querySelector('input').focus();
        nav.querySelector('input').setSelectionRange(at, at);
      };
    if (focused) nav.querySelector(`[data-chat-row="${focused}"]`)?.focus();
  }
  function toggle() {
    change({ hidden: !state.hidden });
    try {
      localStorage.setItem('brief.w701.hidden', String(state.hidden));
    } catch {}
    if (state.hidden) document.querySelector('#chats-show').focus();
  }
  function openSearch() {
    searchOpen = true;
    render();
    nav.querySelector('input').focus();
  }
  function clearSearch() {
    searchOpen = false;
    change({ search: '' });
    nav.querySelector('#chats-search-button').focus();
  }
  nav.onclick = (event) => {
    const row = event.target.closest('[data-chat-row]');
    if (!row) return;
    focusId = row.dataset.chatRow;
    if (event.target.closest('[data-menu]'))
      emit('menu', { id: focusId, anchor: event.target.closest('button') });
    else if (event.target.closest('[data-beside]')) emit('open', { id: focusId, beside: true });
    else if (event.target.closest('[data-answer]') || event.shiftKey)
      emit('answer', { id: focusId, popup: event.shiftKey });
    else emit('open', { id: focusId, newTab: event.ctrlKey || event.metaKey });
  };
  nav.oncontextmenu = (event) => {
    const row = event.target.closest('[data-chat-row]');
    if (row) {
      event.preventDefault();
      emit('menu', { id: row.dataset.chatRow, anchor: row });
    }
  };
  nav.onkeydown = (event) => {
    if (event.target.matches('input') && !['Escape', 'ArrowDown', 'ArrowUp', 'Enter'].includes(event.key))
      return;
    const items = [...nav.querySelectorAll('[data-chat-row]')];
    let index = items.indexOf(event.target.closest('[data-chat-row]'));
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      items[(index + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]?.focus();
    }
    if (event.key === 'Escape' && searchOpen) {
      event.preventDefault();
      clearSearch();
    }
    if (event.key === '/' && !event.target.matches('input')) {
      event.preventDefault();
      openSearch();
    }
    const id = event.target.closest('[data-chat-row]')?.dataset.chatRow;
    if (!id) return;
    if (event.key === 'Enter') {
      event.preventDefault();
      emit('open', { id, beside: event.ctrlKey });
    }
    if (event.key.toLowerCase() === 'a') {
      event.preventDefault();
      emit('answer', { id, popup: event.shiftKey });
    }
    if (event.key === 'Delete') {
      event.preventDefault();
      emit('delete', { id });
    }
    if (event.shiftKey && event.key === 'F10') {
      event.preventDefault();
      emit('menu', { id, anchor: event.target });
    }
  };
  document.querySelector('#chats-show').onclick = toggle;
  document.addEventListener('keydown', (event) => {
    if (event.ctrlKey && event.shiftKey && event.key.toLowerCase() === 'b') {
      event.preventDefault();
      toggle();
    }
    if (!event.target.closest('input,textarea,dialog') && event.key === 'n') {
      event.preventDefault();
      emit('new');
    }
  });
  listen(render);
  render();
  return { render };
}
