import { initHistoryMenu } from './capture-history-menu.js';
import {
  state,
  change,
  subscribe,
  icon,
  escapeHtml,
  boundary,
  confirmDrop,
  toast,
} from './capture-state.js';
export function initLately() {
  const list = document.querySelector('#lately-list');
  if (!list) return;
  const picked = new Set();
  let knownIds = new Set(state.entries.map((entry) => entry.id));
  let focusId, anchorId;
  function render() {
    if (!state.entries.some((entry) => entry.id === focusId)) focusId = state.entries[0]?.id;
    const focused = document.activeElement.closest?.('[data-entry]')?.dataset.entry;
    for (const id of picked) if (!state.entries.some((entry) => entry.id === id)) picked.delete(id);
    list.innerHTML = state.entries
      .slice(0, 20)
      .map(
        (entry, index) =>
          `<div class="history-row${picked.has(entry.id) ? ' picked' : ''}${!knownIds.has(entry.id) ? ' fresh' : ''}" role="option" aria-selected="${picked.has(entry.id)}" aria-label="${escapeHtml(entry.title)}, ${entry.kind}, ${escapeHtml(entry.project)}" tabindex="${entry.id === focusId || (!focusId && index === 0) ? 0 : -1}" data-entry="${entry.id}" draggable="true"><span class="gutter">${icon('k-' + entry.kind)}<button class="pick-box" tabindex="-1" aria-label="Pick: ${escapeHtml(entry.title)}" aria-pressed="${picked.has(entry.id)}">${picked.has(entry.id) ? icon('check', 12) : ''}</button></span><span class="history-copy"><b>${escapeHtml(entry.title)}</b><span>${escapeHtml(entry.project)} · ${entry.time}</span></span><span class="quick"><button tabindex="-1" data-quick="agent" aria-label="Send to agent: ${escapeHtml(entry.title)}">${icon('desk', 16)}</button><button tabindex="-1" data-quick="copy" aria-label="Copy: ${escapeHtml(entry.title)}">${icon('copyi', 16)}</button><button tabindex="-1" data-quick="more" aria-label="More: ${escapeHtml(entry.title)}">${icon('more', 16)}</button></span></div>`,
      )
      .join('');
    knownIds = new Set(state.entries.map((entry) => entry.id));
    document.querySelector('#history-empty').hidden = !!state.entries.length;
    const bar = document.querySelector('#history-bar');
    bar.hidden = !picked.size;
    bar.setAttribute('aria-label', `${picked.size} picked`);
    bar.innerHTML = `<button data-history-action="clear" aria-label="let go">${icon('x', 14)}${picked.size}</button><span class="spacer"></span><button data-history-action="agent" aria-label="send to agent">${icon('desk', 18)}</button><button data-history-action="copy" aria-label="copy">${icon('copyi', 18)}</button><button data-history-action="drop" aria-label="drop">${icon('bin', 18)}</button>`;
    if (focused) list.querySelector(`[data-entry="${focused}"]`)?.focus({ preventScroll: true });
  }
  function select(id, range = false) {
    if (range && anchorId) {
      const ids = state.entries.map((entry) => entry.id);
      const edges = [ids.indexOf(anchorId), ids.indexOf(id)].sort((a, b) => a - b);
      ids.slice(edges[0], edges[1] + 1).forEach((key) => picked.add(key));
    } else {
      if (picked.has(id)) picked.delete(id);
      else picked.add(id);
      anchorId = id;
    }
    render();
  }
  async function copy(ids) {
    await navigator.clipboard.writeText(
      state.entries
        .filter((entry) => ids.includes(entry.id))
        .map((entry) => [entry.title, ...entry.notes].join('\n'))
        .join('\n'),
    );
    boundary('copied', { ids });
  }
  function open(id, where = 'here') {
    if (where === 'tab') {
      const tabs = document.querySelector('#opened-tabs');
      if (tabs && !tabs.querySelector(`[data-opened="${id}"]`)) {
        const tab = document.createElement('button');
        tab.dataset.opened = id;
        tab.textContent = state.entries.find((entry) => entry.id === id).title;
        tab.setAttribute('role', 'tab');
        tab.setAttribute('aria-selected', 'false');
        tab.onclick = () => boundary('open brief', { id });
        tabs.append(tab);
      }
    }
    boundary('open brief', { id, where });
  }
  const showMenu = initHistoryMenu(list, open, copy);
  list.addEventListener('focusin', (event) => {
    const row = event.target.closest('[data-entry]');
    if (row) {
      focusId = row.dataset.entry;
      list
        .querySelectorAll('[data-entry]')
        .forEach((item) => (item.tabIndex = item === row ? 0 : -1));
    }
  });
  list.addEventListener('click', (event) => {
    const row = event.target.closest('[data-entry]');
    if (!row) return;
    const id = row.dataset.entry;
    const quick = event.target.closest('[data-quick]')?.dataset.quick;
    if (event.target.closest('.pick-box') || event.shiftKey) select(id, event.shiftKey);
    else if (quick === 'copy') copy([id]);
    else if (quick === 'agent') boundary('new chat tab', { ids: [id] });
    else if (quick === 'more') showMenu(id, event.target.closest('button'));
    else open(id, event.ctrlKey || event.metaKey ? 'tab' : 'here');
  });
  list.addEventListener('auxclick', (event) => {
    if (event.button === 1) {
      event.preventDefault();
      const id = event.target.closest('[data-entry]')?.dataset.entry;
      if (id) open(id, 'tab');
    }
  });
  list.addEventListener('contextmenu', (event) => {
    const row = event.target.closest('[data-entry]');
    if (row) {
      event.preventDefault();
      showMenu(row.dataset.entry, row, event);
    }
  });
  list.addEventListener('keydown', (event) => {
    const row = event.target.closest('[data-entry]');
    if (!row) return;
    const id = row.dataset.entry,
      index = state.entries.findIndex((entry) => entry.id === id);
    if (['ArrowDown', 'ArrowUp'].includes(event.key)) {
      event.preventDefault();
      const next =
        state.entries[
          (index + (event.key === 'ArrowDown' ? 1 : -1) + state.entries.length) %
            state.entries.length
        ];
      if (event.shiftKey) {
        anchorId ||= id;
        select(next.id, true);
      }
      focusId = next.id;
      list.querySelector(`[data-entry="${next.id}"]`).focus();
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      open(id, event.ctrlKey || event.metaKey ? 'beside' : 'here');
    }
    if (event.key.toLowerCase() === 'x') {
      event.preventDefault();
      select(id);
    }
    if (event.key === 'Delete') {
      event.preventDefault();
      confirmDrop(picked.size ? [...picked] : [id], row);
    }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'c') {
      event.preventDefault();
      copy(picked.size ? [...picked] : [id]);
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      if (picked.size) {
        picked.clear();
        render();
      } else document.querySelector('#editor')?.focus();
    }
    if (event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10')) {
      event.preventDefault();
      showMenu(id, row);
    }
  });
  document.querySelector('#history-bar').addEventListener('click', (event) => {
    const action = event.target.closest('[data-history-action]')?.dataset.historyAction;
    if (!action) return;
    if (action === 'clear') {
      picked.clear();
      render();
    } else if (action === 'drop') confirmDrop([...picked], event.target.closest('button'));
    else if (action === 'copy') copy([...picked]);
    else boundary('new chat tab', { ids: [...picked] });
  });
  list.addEventListener('dragstart', (event) => {
    const row = event.target.closest('[data-entry]');
    if (row) {
      event.dataTransfer.setData('text/brief', row.dataset.entry);
      row.classList.add('dragging');
      document.querySelector('#pin-targets').hidden = false;
    }
  });
  list.addEventListener('dragend', () => {
    list.querySelectorAll('.dragging').forEach((row) => row.classList.remove('dragging'));
    document.querySelector('#pin-targets').hidden = true;
  });
  document.querySelectorAll('[data-pin]').forEach((pin) => {
    pin.addEventListener('dragover', (event) => {
      if (event.dataTransfer.types.includes('text/brief')) {
        event.preventDefault();
        pin.classList.add('landing');
      }
    });
    pin.addEventListener('dragleave', () => pin.classList.remove('landing'));
    pin.addEventListener('drop', (event) => {
      event.preventDefault();
      const id = event.dataTransfer.getData('text/brief'),
        entry = state.entries.find((entry) => entry.id === id);
      pin.classList.remove('landing');
      if (!entry) return;
      const before = state.entries;
      change({
        entries: state.entries.map((row) =>
          row.id === id ? { ...row, project: pin.dataset.pin } : row,
        ),
      });
      toast('moved to ' + pin.dataset.pin, () => change({ entries: before }));
    });
  });
  document.querySelector('#empty-history')?.addEventListener('change', (event) => {
    change({
      entries: event.target.checked
        ? []
        : structuredClone(JSON.parse(JSON.stringify(fixturesForEmpty))),
    });
  });
  const fixturesForEmpty = structuredClone(state.entries);
  subscribe(render);
  render();
}
