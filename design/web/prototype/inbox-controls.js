import {
  state,
  fixture,
  find,
  active,
  icon,
  html,
  update,
  subscribe,
  stepSort,
  openBrief,
  boundary,
  confirmDrop,
  toast,
  undo,
} from './inbox-state.js';
export function initControls(filing) {
  const menu = document.querySelector('#inbox-menu');
  let trigger;
  function close() {
    menu.hidden = true;
    if (trigger?.isConnected) trigger.focus();
  }
  function show(anchor, event) {
    trigger = anchor;
    menu.hidden = false;
    const rect = anchor.getBoundingClientRect(),
      box = menu.getBoundingClientRect();
    menu.style.left =
      Math.max(8, Math.min(event?.clientX ?? rect.right - box.width, innerWidth - box.width - 8)) +
      'px';
    menu.style.top =
      Math.max(8, Math.min(event?.clientY ?? rect.bottom + 8, innerHeight - box.height - 8)) + 'px';
    menu.querySelector('button').focus();
  }
  document.querySelector('#sort-inbox').onclick = (event) => {
    menu.innerHTML =
      '<div class="menu-head"><b>sort to brief</b></div>' +
      ['newest first', 'oldest first', 'by type']
        .map(
          (value) =>
            `<button role="menuitemradio" aria-checked="${state.sort === value}" data-sort="${value}">${value}<span>${state.sort === value ? '✓' : ''}</span></button>`,
        )
        .join('') +
      '<div class="separator"></div><small>needs you stays on top</small>';
    show(event.currentTarget);
  };
  function context(id, anchor, event) {
    menu.innerHTML =
      `<div class="menu-head"><b>${html(id === 'auth' ? 'which auth provider?' : find(id).title)}</b></div>` +
      [
        ['open', 'open'],
        ['open in a new tab', 'tab'],
        ['open beside', 'beside'],
        [id === 'auth' ? 'answer' : 'file', id === 'auth' ? 'answer' : 'file'],
        ['drop', 'drop'],
      ]
        .map(
          ([label, action]) =>
            `<button role="menuitem" data-action="${action}" data-id="${id}" class="${action === 'drop' ? 'danger' : ''}">${label}</button>`,
        )
        .join('');
    show(anchor, event);
  }
  menu.onclick = (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.sort) {
      update({ sort: button.dataset.sort });
      close();
      return;
    }
    const id = button.dataset.id,
      action = button.dataset.action;
    close();
    if (['open', 'tab', 'beside'].includes(action))
      openBrief(id, action === 'open' ? 'here' : action);
    if (action === 'file') filing.open([id], trigger);
    if (action === 'answer') boundary('answer brief', { id });
    if (action === 'drop') confirmDrop([id], trigger);
  };
  menu.onkeydown = (event) => {
    const buttons = [...menu.querySelectorAll('button')],
      index = buttons.indexOf(document.activeElement);
    if (['ArrowUp', 'ArrowDown'].includes(event.key)) {
      event.preventDefault();
      buttons[
        (index + (event.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length
      ].focus();
    }
    if (event.key === 'Escape' || event.key === 'Tab') {
      event.preventDefault();
      close();
    }
  };
  document.addEventListener('pointerdown', (event) => {
    if (!event.target.closest('#inbox-menu')) menu.hidden = true;
  });
  document.querySelector('#inbox-undo').onclick = undo;
  document.querySelector('#rail-sort').onclick = stepSort;
  document.querySelector('#rail-width').onclick = () => update({ wide: !state.wide });
  document.querySelector('#inbox-new').onclick = () => boundary('new brief on dump');
  document.addEventListener('keydown', (event) => {
    if (
      event.target.closest('input,textarea,[contenteditable]') ||
      document.querySelector('dialog[open]')
    )
      return;
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') {
      if (undo()) event.preventDefault();
    }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'b') {
      event.preventDefault();
      update({ wide: !state.wide });
    }
    if (event.key.toLowerCase() === 'n' && !event.ctrlKey && !event.metaKey) {
      event.preventDefault();
      boundary('new brief on dump');
    }
  });
  document.querySelector('#simulate-arrival').onclick = () => {
    const id = 'arrival-' + Date.now();
    state.rows.unshift({
      id,
      title: 'share sheet drops the link',
      kind: 'glitch',
      day: 'today',
      meta: 'chrome · now',
      order: Math.min(0, ...state.rows.map((row) => row.order)) - 1,
      fresh: true,
    });
    update();
    toast('one landed from chrome', null, () => openBrief(id));
    setTimeout(() => {
      const row = find(id);
      if (row) {
        row.fresh = false;
        update();
      }
    }, 1200);
  };
  let saved;
  document.querySelector('#simulate-empty').onchange = (event) => {
    if (event.target.checked) {
      saved = structuredClone({ rows: state.rows, needs: state.needs });
      update({ rows: [], needs: false });
    } else update(saved || { rows: structuredClone(fixture), needs: true });
  };
  return context;
}
