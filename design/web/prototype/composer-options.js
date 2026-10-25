import { html, icon, announce, fullMotion } from './chat-state.js';
export function initComposerOptions(api) {
  const pop = document.querySelector('#composer-popover');
  const accessButton = document.querySelector('#composer-access'),
    modelButton = document.querySelector('#composer-model'),
    effortButton = document.querySelector('#composer-effort');
  const accessRows = [
    ['ask', 'asks before each change'],
    ['edit', 'edits files, asks before commands'],
    ['full', 'runs anything in ~/dev/brief'],
  ];
  const models = ['opus 5.5', 'sonnet 5', 'haiku 5'],
    efforts = ['low', 'medium', 'high', 'extra high'];
  const favourites = new Set(models);
  let access = 'full',
    model = models[0],
    effort = 'high',
    kind = '',
    anchor,
    selected = 0,
    filtered = models;
  const storageKey = 'brief.prototype.w602.options.fix-redirect-loop.michu-pc';
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey) || '{}');
    if (accessRows.some(([name]) => name === stored.access)) access = stored.access;
    if (models.includes(stored.model)) model = stored.model;
    if (efforts.includes(stored.effort)) effort = stored.effort;
  } catch {
    /* Defaults remain available. */
  }
  function saveOptions() {
    try {
      localStorage.setItem(storageKey, JSON.stringify({ access, model, effort }));
    } catch {
      /* In-memory choices remain. */
    }
  }
  accessButton.innerHTML = icon('shield', 12) + `<span>${access}</span>`;
  modelButton.innerHTML = model + icon('chevd', 11);
  effortButton.innerHTML = effort + icon('chevd', 11);
  function close() {
    pop.hidden = true;
    anchor?.setAttribute('aria-expanded', 'false');
    kind = '';
  }
  function open(type, button) {
    kind = type;
    anchor = button;
    button.setAttribute('aria-expanded', 'true');
    pop.hidden = false;
    pop.style.bottom = `${document.querySelector('#chat-dock-wrap').offsetHeight - api.composer.offsetTop + 12}px`;
    pop.className = 'composer-options ' + (type === 'model' ? 'model-options' : '');
    pop.style.left =
      Math.max(0, Math.min(button.offsetLeft, api.composer.clientWidth - (type === 'model' ? 400 : 300))) +
      'px';
    if (fullMotion())
      pop.animate(
        [
          { opacity: 0, transform: 'translateY(8px)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 160, easing: 'ease-out' },
      );
  }
  function choices(rows, current, onPick, heading, foot) {
    selected = Math.max(
      0,
      rows.findIndex((row) => row[0] === current),
    );
    pop.innerHTML = `<header>${heading}</header><div role="listbox" aria-label="${kind}">${rows.map(([name, desc], i) => `<button role="option" aria-selected="${i === selected}" data-choice="${i}">${icon(i === selected ? 'check' : 'shield', 16)}<span><b>${html(name)}</b>${desc ? `<em>${html(desc)}</em>` : ''}</span>${kind === 'effort' ? `<kbd>alt ${i + 1}</kbd>` : ''}</button>`).join('')}</div><footer>${foot}</footer>`;
    pop
      .querySelectorAll('[data-choice]')
      .forEach((button) => (button.onclick = () => onPick(+button.dataset.choice)));
    pop.querySelector(`[data-choice="${selected}"]`).focus();
    pop.onkeydown = (event) => {
      if (!['ArrowUp', 'ArrowDown', 'Enter', 'Escape'].includes(event.key)) return;
      event.preventDefault();
      event.stopPropagation();
      if (event.key === 'Escape') {
        close();
        anchor.focus();
        return;
      }
      if (event.key === 'Enter') {
        onPick(selected);
        return;
      }
      selected = (selected + (event.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length;
      pop
        .querySelectorAll('[data-choice]')
        .forEach((button, i) => button.setAttribute('aria-selected', i === selected));
      pop.querySelector(`[data-choice="${selected}"]`).focus();
    };
  }
  accessButton.onclick = () => {
    open('access', accessButton);
    choices(
      accessRows,
      access,
      (i) => {
        access = accessRows[i][0];
        saveOptions();
        accessButton.innerHTML = icon('shield', 12) + `<span>${access}</span>`;
        close();
        api.field.focus();
        announce(`access ${access} · this chat only`);
      },
      'access · how much claude may do here',
      'this chat only · ↑ ↓ enter · new chats use settings',
    );
  };
  function setEffort(i) {
    effort = efforts[i];
    saveOptions();
    effortButton.innerHTML = effort + icon('chevd', 11);
    close();
    api.field.focus();
    announce(`effort ${effort} · from the next turn`);
  }
  effortButton.onclick = () => {
    open('effort', effortButton);
    choices(
      efforts.map((name) => [name, '']),
      effort,
      setEffort,
      'effort · from the next turn',
      'alt 1–4 · ↑ ↓ enter',
    );
  };
  function setModel(i) {
    if (!filtered[i]) return;
    model = filtered[i];
    saveOptions();
    modelButton.innerHTML = model + icon('chevd', 11);
    close();
    api.field.focus();
    announce(`model ${model} · claude stays`);
  }
  function renderModels(query = '', onlyFavourites = false) {
    filtered = models.filter(
      (name) => name.includes(query.toLowerCase()) && (!onlyFavourites || favourites.has(name)),
    );
    const list = pop.querySelector('#composer-model-list');
    selected = Math.max(0, filtered.indexOf(model));
    list.innerHTML =
      filtered
        .map(
          (name, i) =>
            `<div class="model-row"><button role="option" aria-selected="${name === model}" data-model="${i}"><b>${name}</b><em>c · claude</em></button><kbd>ctrl ${models.indexOf(name) + 1}</kbd><button data-favourite="${name}" aria-label="Favourite ${name}" aria-pressed="${favourites.has(name)}">${icon('star', 14)}</button></div>`,
        )
        .join('') +
      `<button class="older-models" id="composer-older">older models <em>3 models</em></button>`;
    list.querySelectorAll('[data-model]').forEach((b) => (b.onclick = () => setModel(+b.dataset.model)));
    list.querySelectorAll('[data-favourite]').forEach(
      (b) =>
        (b.onclick = () => {
          const name = b.dataset.favourite;
          favourites.has(name) ? favourites.delete(name) : favourites.add(name);
          renderModels(query, onlyFavourites);
        }),
    );
    list.querySelector('#composer-older').onclick = () =>
      announce('3 models · no older models in this fixture');
  }
  modelButton.onclick = () => {
    open('model', modelButton);
    pop.innerHTML = `<nav aria-label="Agents"><button id="composer-favourites" aria-label="Favourites">${icon('star', 17)}</button><button class="selected" aria-label="Claude">c</button><button disabled aria-label="Codex locked to another chat" title="this chat stays on claude">x${icon('lock', 10)}</button><button disabled aria-label="Antigravity locked to another chat" title="this chat stays on claude">a${icon('lock', 10)}</button></nav><section><input id="composer-model-search" aria-label="Search models" placeholder="search models"><div id="composer-model-list" role="listbox" aria-label="Claude models"></div></section><footer>this chat stays on claude · start a new chat for another</footer>`;
    let onlyFavourites = false;
    const search = pop.querySelector('input');
    search.oninput = () => renderModels(search.value, onlyFavourites);
    pop.querySelector('#composer-favourites').onclick = () => {
      onlyFavourites = !onlyFavourites;
      renderModels(search.value, onlyFavourites);
    };
    renderModels();
    search.focus();
    pop.onkeydown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        close();
        modelButton.focus();
      }
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        selected = (selected + (event.key === 'ArrowDown' ? 1 : -1) + filtered.length) % filtered.length;
        pop
          .querySelectorAll('[data-model]')
          .forEach((b, i) => b.setAttribute('aria-selected', i === selected));
      }
      if (event.key === 'Enter') {
        event.preventDefault();
        setModel(selected);
      }
    };
  };
  document.addEventListener('keydown', (event) => {
    if (document.querySelector('dialog[open]')) return;
    if (event.ctrlKey && ['1', '2', '3'].includes(event.key)) {
      event.preventDefault();
      filtered = models;
      setModel(+event.key - 1);
    }
    if (event.altKey && ['1', '2', '3', '4'].includes(event.key)) {
      event.preventDefault();
      setEffort(+event.key - 1);
    }
  });
  document.addEventListener('pointerdown', (event) => {
    if (
      kind &&
      !pop.contains(event.target) &&
      !event.target.closest('#composer-access,#composer-model,#composer-effort,[data-queue-more]')
    )
      close();
  });
  return {
    queueMenu(button, edit, drop) {
      open('queue', button);
      choices(
        [
          ['edit', ''],
          ['drop', ''],
        ],
        'edit',
        (i) => {
          close();
          i ? drop() : edit();
        },
        'queued message',
        '↑ ↓ enter · esc keeps it',
      );
    },
  };
}
