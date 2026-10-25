import { html, icon, announce } from './chats-state.js';
export function initNewChatModels(config) {
  const pop = document.querySelector('#composer-popover'),
    button = document.querySelector('#composer-model');
  const models = {
    claude: ['opus 5.5', 'sonnet 5', 'haiku 5'],
    codex: ['gpt-6.1 sol', 'gpt-6 astra', 'gpt-6 luna'],
    antigravity: [],
  };
  const favourites = new Set([...models.claude, ...models.codex]);
  let agent = 'claude',
    model = 'opus 5.5',
    index = 0,
    onlyFavourites = false;
  function close() {
    pop.hidden = true;
    button.setAttribute('aria-expanded', 'false');
  }
  function pick(value) {
    model = value;
    config.agent = agent;
    config.model = value;
    button.innerHTML = html(value) + icon('chevd', 11);
    close();
    document.querySelector('#chat-reply').focus();
    announce(agent + ' · ' + value);
  }
  function open() {
    pop.hidden = false;
    pop.className = 'composer-options model-options';
    pop.style.left = '0px';
    pop.style.bottom = 'calc(100% + 12px)';
    button.setAttribute('aria-expanded', 'true');
    pop.innerHTML = `<nav role="tablist" aria-label="Agents"><button id="new-model-favourites" aria-label="Favourites">${icon('star', 17)}</button>${Object.keys(
      models,
    )
      .map(
        (name) =>
          `<button role="tab" aria-selected="${name === agent}" aria-label="${name}" data-agent="${name}" ${!config.newChat && name !== config.agent ? 'disabled' : ''}>${name === 'codex' ? 'x' : name[0]}</button>`,
      )
      .join(
        '',
      )}</nav><section><input aria-label="Search models" placeholder="search models"><div role="listbox" aria-label="Models"></div></section><footer>↑ ↓ ← → enter · the agent locks after the first run</footer>`;
    const input = pop.querySelector('input'),
      list = pop.querySelector('[role="listbox"]');
    let filtered;
    function render() {
      filtered = models[agent].filter(
        (name) => name.includes(input.value.toLowerCase()) && (!onlyFavourites || favourites.has(name)),
      );
      index = Math.min(index, Math.max(0, filtered.length - 1));
      list.innerHTML =
        filtered
          .map(
            (name, i) =>
              `<div class="model-row"><button role="option" aria-selected="${i === index}" data-pick-model="${i}"><span><b>${html(name)}</b><em>${agent === 'codex' ? 'x' : agent[0]} · ${agent}</em></span></button><kbd>ctrl ${i + 1}</kbd><button aria-label="Favourite ${name}" data-star="${name}" aria-pressed="${favourites.has(name)}">${icon('star', 14)}</button></div>`,
          )
          .join('') +
        (filtered.length
          ? '<button class="older-models">older models <em>3 models</em></button>'
          : '<p class="picker-empty">models from michu-pc</p>');
      list
        .querySelectorAll('[data-pick-model]')
        .forEach((b) => (b.onclick = () => pick(filtered[+b.dataset.pickModel])));
      list.querySelectorAll('[data-star]').forEach(
        (b) =>
          (b.onclick = () => {
            favourites.has(b.dataset.star)
              ? favourites.delete(b.dataset.star)
              : favourites.add(b.dataset.star);
            render();
          }),
      );
    }
    pop.querySelectorAll('[data-agent]').forEach(
      (b) =>
        (b.onclick = () => {
          agent = b.dataset.agent;
          index = 0;
          render();
          pop
            .querySelectorAll('[data-agent]')
            .forEach((b) => b.setAttribute('aria-selected', b.dataset.agent === agent));
        }),
    );
    pop.querySelector('#new-model-favourites').onclick = () => {
      onlyFavourites = !onlyFavourites;
      render();
    };
    input.oninput = () => {
      index = 0;
      render();
    };
    pop.onkeydown = (e) => {
      if (['Escape', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter'].includes(e.key)) {
        e.preventDefault();
        e.stopPropagation();
        if (e.key === 'Escape') {
          close();
          button.focus();
        } else if (e.key === 'Enter' && filtered[index]) pick(filtered[index]);
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          const agents = Object.keys(models);
          const next =
            agents[
              (agents.indexOf(agent) + (e.key === 'ArrowRight' ? 1 : -1) + agents.length) % agents.length
            ];
          pop.querySelector(`[data-agent="${next}"]:not(:disabled)`)?.click();
        } else {
          index = (index + (e.key === 'ArrowDown' ? 1 : -1) + filtered.length) % filtered.length;
          render();
        }
      }
    };
    render();
    input.focus();
  }
  button.onclick = open;
  document.addEventListener(
    'keydown',
    (e) => {
      if (e.ctrlKey && /^[123]$/.test(e.key) && !document.querySelector('dialog[open]')) {
        e.preventDefault();
        e.stopImmediatePropagation();
        const value = models[agent][+e.key - 1];
        if (value) pick(value);
      }
    },
    true,
  );
  document.addEventListener('pointerdown', (e) => {
    if (!pop.contains(e.target) && !button.contains(e.target)) close();
  });
}
