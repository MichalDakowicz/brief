import { projects, html, icon, emit, announce } from './chats-state.js';
export function initNewChatPickers(api) {
  const pop = document.querySelector('#new-picker');
  let anchor;
  function close() {
    pop.hidden = true;
    anchor?.setAttribute('aria-expanded', 'false');
    anchor?.focus();
  }
  function open(button, title, items, onPick) {
    anchor = button;
    anchor?.setAttribute('aria-expanded', 'true');
    pop.hidden = false;
    pop.innerHTML = `<input aria-label="${title}" placeholder="${title}"><div role="listbox" aria-label="${title}"></div>`;
    const input = pop.querySelector('input'),
      list = pop.querySelector('[role="listbox"]');
    let selected = 0,
      filtered;
    function render() {
      filtered = items.filter((item) =>
        (item[0] + ' ' + item[1]).toLowerCase().includes(input.value.toLowerCase()),
      );
      selected = Math.min(selected, Math.max(0, filtered.length - 1));
      list.innerHTML = filtered
        .map(
          ([name, meta, glyph], i) =>
            `<button role="option" aria-selected="${i === selected}" data-index="${i}">${icon(glyph || 'proj', 15)}<span>${html(name)}</span><em>${html(meta || '')}</em></button>`,
        )
        .join('');
      list.querySelectorAll('button').forEach((b) => (b.onclick = () => pick(+b.dataset.index)));
    }
    function pick(i) {
      if (!filtered[i]) return;
      const item = filtered[i];
      close();
      onPick(item);
    }
    input.oninput = () => {
      selected = 0;
      render();
    };
    pop.onkeydown = (e) => {
      if (!['ArrowDown', 'ArrowUp', 'Enter', 'Escape'].includes(e.key)) return;
      e.preventDefault();
      e.stopPropagation();
      if (e.key === 'Escape') close();
      else if (e.key === 'Enter') pick(selected);
      else {
        selected = (selected + (e.key === 'ArrowDown' ? 1 : -1) + filtered.length) % filtered.length;
        render();
      }
    };
    render();
    input.focus();
  }
  function openProject() {
    open(
      document.querySelector('#new-project'),
      'find a project',
      [...projects, ['new project', '', 'plus'], ['no project', 'pick a folder', 'x']],
      (item) => {
        if (item[0] === 'new project') {
          emit('boundary', { action: 'new project · W301' });
          return;
        }
        api.setProject(item[0] === 'no project' ? null : projects.find((p) => p[0] === item[0]));
      },
    );
  }
  function openFolder() {
    open(
      document.querySelector('#new-folder'),
      'find a folder on michu-pc',
      [
        ['~/dev/brief', 'brief', 'fopen'],
        ['~/mods/create', 'recent', 'fopen'],
        ['~/scratch', 'recent', 'fopen'],
        ['~/Downloads/exports', 'trusted folders', 'shield'],
        ['a new folder…', 'michu-pc makes it', 'plus'],
        ['another folder…', 'michu-pc trusts it', 'fopen'],
      ],
      (item) => {
        if (item[0] === 'a new folder…') {
          emit('folder-dialog', { creating: true, onPick: (path) => api.setFolder(path, true) });
        } else if (item[0] === 'another folder…') {
          emit('folder-dialog', { creating: false, onPick: (path) => api.setFolder(path, true) });
        } else api.setFolder(item[0], false);
      },
    );
  }
  document.addEventListener('pointerdown', (e) => {
    if (
      !pop.hidden &&
      !pop.contains(e.target) &&
      !e.target.closest('#new-project,#new-folder,#greeting-project')
    ) {
      pop.hidden = true;
      anchor?.setAttribute('aria-expanded', 'false');
    }
  });
  return { openProject, openFolder, close };
}
