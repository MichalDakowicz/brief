import { state, html, icon, update, fileRows, announce } from './inbox-state.js';
export function initFiling() {
  const pop = document.querySelector('#filing-popover'),
    input = document.querySelector('#file-find'),
    chips = document.querySelector('#filing-chips');
  let ids = [],
    trigger,
    index = 0,
    asking = false,
    matches = [];
  function render() {
    const query = input.value.trim().toLowerCase();
    matches = state.projects.filter(
      (project) =>
        (state.shelf === 'every shelf' || project.shelf === state.shelf) &&
        project.name.toLowerCase().includes(query),
    );
    index = Math.min(index, Math.max(0, matches.length - 1));
    document.querySelector('#file-label').textContent =
      (ids.length > 1 ? 'file ' + ids.length + ' to' : 'file to') +
      (query ? ' · ' + (matches.length ? matches.length + ' found' : 'nothing found') : '');
    chips.innerHTML = matches
      .map(
        (project, i) =>
          `<button role="option" aria-selected="${i === index}" id="file-option-${i}" data-file-index="${i}" class="chip"><i style="background:${project.color}"></i>${html(project.name)}</button>`,
      )
      .join('');
    input.setAttribute(
      'aria-activedescendant',
      matches.length ? 'file-option-' + index : 'make-project',
    );
    const make = document.querySelector('#make-project');
    make.hidden = !!matches.length || !query;
    make.classList.toggle('asking', asking);
    make.textContent = asking
      ? 'make ' + input.value.trim() + ' and file it?'
      : 'make ' +
        input.value.trim() +
        ' on ' +
        (state.shelf === 'every shelf' ? 'apps' : state.shelf);
    document.querySelector('#new-filing-project').hidden = !!query;
    document.querySelector('#file-footer').textContent = asking
      ? 'enter again makes it · esc backs out'
      : '← → move · enter files · esc closes';
  }
  function close() {
    pop.hidden = true;
    input.setAttribute('aria-expanded', 'false');
    if (trigger?.isConnected) trigger.focus();
  }
  function choose() {
    if (matches.length) {
      const name = matches[index].name;
      close();
      fileRows(ids, name);
    } else if (input.value.trim()) {
      if (!asking) {
        asking = true;
        render();
        announce('make ' + input.value.trim() + ' and file it? Enter again makes it');
      } else {
        const name = input.value.trim();
        close();
        fileRows(ids, name, true);
      }
    }
  }
  function open(keys, anchor) {
    ids = keys.filter((id) => id !== 'auth');
    if (!ids.length) {
      announce('answer this brief first');
      return;
    }
    trigger = anchor;
    input.value = '';
    input.placeholder = 'a project, or type to find one';
    index = 0;
    asking = false;
    document.querySelector('#file-shelf').value = state.shelf;
    pop.hidden = false;
    input.setAttribute('aria-expanded', 'true');
    render();
    const rect = anchor.getBoundingClientRect(),
      box = pop.getBoundingClientRect();
    pop.style.left = Math.max(8, Math.min(rect.right - 340, innerWidth - 348)) + 'px';
    pop.style.top = Math.max(8, Math.min(rect.bottom + 8, innerHeight - box.height - 8)) + 'px';
    input.focus();
  }
  input.addEventListener('input', () => {
    index = 0;
    asking = false;
    render();
  });
  input.addEventListener('keydown', (event) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp'].includes(event.key)) {
      event.preventDefault();
      asking = false;
      if (matches.length)
        index =
          (index + (['ArrowRight', 'ArrowDown'].includes(event.key) ? 1 : -1) + matches.length) %
          matches.length;
      render();
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      choose();
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      if (asking) {
        asking = false;
        render();
      } else close();
    } else if (asking && event.key !== 'Enter') {
      asking = false;
      render();
    }
  });
  chips.addEventListener('click', (event) => {
    const button = event.target.closest('[data-file-index]');
    if (button) {
      index = Number(button.dataset.fileIndex);
      choose();
    }
  });
  document.querySelector('#make-project').onclick = choose;
  document.querySelector('#new-filing-project').onclick = () => {
    input.value = '';
    input.placeholder = 'new project name';
    input.focus();
  };
  document.querySelector('#file-shelf').onchange = (event) => {
    update({ shelf: event.target.value });
    asking = false;
    index = 0;
    render();
    input.focus();
  };
  pop.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && event.target !== input) {
      event.preventDefault();
      close();
    }
  });
  document.addEventListener('pointerdown', (event) => {
    if (!event.target.closest('#filing-popover') && !pop.hidden) {
      pop.hidden = true;
      input.setAttribute('aria-expanded', 'false');
    }
  });
  return { open, close };
}
