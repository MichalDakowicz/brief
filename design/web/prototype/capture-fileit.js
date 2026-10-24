import { state, change, subscribe, icon, guessedKind, boundary, drop } from './capture-state.js';
const shelves = ['every shelf', 'apps', 'minecraft mods', 'school'];
const projects = {
  apps: [
    ['brief', '#a3e635'],
    ['solar', '#8b5cf6'],
    ['radar', '#3b82f6'],
    ['lidar', '#f43f5e'],
  ],
  'minecraft mods': [
    ['create', '#f59e0b'],
    ['voxel fix', '#a3e635'],
    ['worldgen', '#22d3ee'],
    ['shaders', '#8b5cf6'],
  ],
  school: [],
};
const kinds = ['glitch', 'removal', 'idea', 'question', 'research', 'copy', 'design'];
export function initFileIt() {
  const root = document.querySelector('#filing');
  if (!root) return;
  const shelfButton = document.querySelector('#shelf-name');
  const popup = document.querySelector('#shelves');
  let projectFocus = 0,
    kindFocus = 0;
  function selectProject(name, additive) {
    let selected = [...state.projects];
    if (name === 'to brief') selected = [];
    else if (additive)
      selected = selected.includes(name)
        ? selected.filter((project) => project !== name)
        : [...selected, name];
    else selected = selected.length === 1 && selected[0] === name ? [] : [name];
    change({ projects: selected });
  }
  function render() {
    const active = document.activeElement?.dataset.project || document.activeElement?.dataset.kind;
    const available =
      state.shelf === 'every shelf'
        ? [...projects.apps, ...projects['minecraft mods']]
        : projects[state.shelf];
    shelfButton.innerHTML = `${state.shelf}${icon('chevd', 13)}`;
    document.querySelector('#project-count').textContent =
      state.projects.length > 1 ? state.projects.length : '';
    document.querySelector('#project-count').hidden = state.projects.length < 2;
    const buttons = [['to brief', null], ...available];
    projectFocus = Math.min(projectFocus, buttons.length - 1);
    document.querySelector('#projects').innerHTML = buttons
      .map(
        ([name, color], index) =>
          `<button class="chip${!color ? ' ghost' : ''}" aria-pressed="${name === 'to brief' ? !state.projects.length : state.projects.includes(name)}" data-project="${name}" tabindex="${index === projectFocus ? 0 : -1}">${color ? `<span class="project-color" style="background:${color}"></span>` : ''}${name}</button>`,
      )
      .join('');
    document.querySelector('#kinds').innerHTML = kinds
      .map(
        (kind, index) =>
          `<button class="chip" aria-pressed="${guessedKind() === kind}" data-kind="${kind}" tabindex="${index === kindFocus ? 0 : -1}">${icon('k-' + kind, 16)}${kind}${!state.kind && guessedKind() === kind ? '<span class="guessed">guessed</span>' : ''}</button>`,
      )
      .join('');
    if (active)
      [...root.querySelectorAll('.chip')]
        .find((button) => button.dataset.project === active || button.dataset.kind === active)
        ?.focus({ preventScroll: true });
  }
  function step(direction) {
    const index = shelves.indexOf(state.shelf);
    const next = shelves[(index + direction + shelves.length) % shelves.length];
    const chips = document.querySelector('#projects');
    chips.style.setProperty('--step', direction > 0 ? '20px' : '-20px');
    chips.classList.remove('stepping');
    void chips.offsetWidth;
    chips.classList.add('stepping');
    change({ shelf: next });
  }
  root.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.project) {
      projectFocus = [...button.parentElement.children].indexOf(button);
      selectProject(button.dataset.project, event.ctrlKey || event.metaKey || event.shiftKey);
    }
    if (button.dataset.kind) {
      kindFocus = kinds.indexOf(button.dataset.kind);
      change({ kind: state.kind === button.dataset.kind ? null : button.dataset.kind });
    }
    if (button.dataset.step) step(Number(button.dataset.step));
  });
  for (const selector of ['#projects', '#kinds'])
    document.querySelector(selector).addEventListener('keydown', (event) => {
      if (event.key === 'Tab') {
        const target = event.shiftKey
          ? selector === '#projects'
            ? document.querySelector('#editor')
            : document.querySelector('#projects [tabindex="0"]')
          : selector === '#projects'
            ? document.querySelector('#kinds [tabindex="0"]')
            : document.querySelector('#lately-list [tabindex="0"]');
        if (target) {
          event.preventDefault();
          target.focus();
          return;
        }
      }
      const buttons = [...event.currentTarget.children];
      let index = buttons.indexOf(document.activeElement);
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) {
        event.preventDefault();
        if (event.key === 'Home') index = 0;
        else if (event.key === 'End') index = buttons.length - 1;
        else if (['ArrowLeft', 'ArrowRight'].includes(event.key))
          index = (index + (event.key === 'ArrowRight' ? 1 : -1) + buttons.length) % buttons.length;
        else {
          const current = buttons[index].getBoundingClientRect();
          const candidates = buttons
            .map((button, i) => ({ box: button.getBoundingClientRect(), i }))
            .filter(({ box }) =>
              event.key === 'ArrowDown' ? box.top > current.top + 2 : box.top < current.top - 2,
            );
          candidates.sort(
            (a, b) =>
              Math.abs(a.box.top - current.top) - Math.abs(b.box.top - current.top) ||
              Math.abs(a.box.left - current.left) - Math.abs(b.box.left - current.left),
          );
          index = candidates[0]?.i ?? index;
        }
        buttons.forEach((button, i) => (button.tabIndex = i === index ? 0 : -1));
        buttons[index].focus();
        if (selector === '#projects') projectFocus = index;
        else kindFocus = index;
      }
      if (event.key === ' ' && (event.ctrlKey || event.metaKey) && selector === '#projects') {
        event.preventDefault();
        selectProject(document.activeElement.dataset.project, true);
      }
      if (['[', ']'].includes(event.key)) {
        event.preventDefault();
        step(event.key === ']' ? 1 : -1);
      }
      if (event.key === 'Enter') {
        event.preventDefault();
        drop();
      }
    });
  shelfButton.addEventListener('click', () => {
    popup.hidden = !popup.hidden;
    shelfButton.setAttribute('aria-expanded', String(!popup.hidden));
    if (popup.hidden) return;
    popup.innerHTML = `<div class="menu-head"><b>shelves</b><span>pick one · the pencil renames it</span></div>${shelves.map((shelf, index) => `<div class="shelf-option"><button role="menuitem" data-shelf="${shelf}" class="${state.shelf === shelf ? 'current' : ''}">${icon('proj', 16)}${shelf}<span>${[44, 24, 11, 0][index]}</span></button>${index ? `<button role="menuitem" data-edit="${shelf}" aria-label="Edit shelf: ${shelf}">${icon('pencil', 14)}</button>` : ''}</div>${index === 0 ? '<div class="separator"></div>' : ''}`).join('')}<div class="separator"></div><button role="menuitem" data-new>${icon('plus', 16)}new shelf</button>`;
    const anchor = shelfButton.getBoundingClientRect();
    popup.style.left = `${Math.max(8, anchor.right - 280)}px`;
    popup.style.top = `${anchor.bottom + 6}px`;
    popup.querySelector('.current')?.focus();
  });
  const close = () => {
    popup.hidden = true;
    shelfButton.setAttribute('aria-expanded', 'false');
  };
  popup.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.shelf) change({ shelf: button.dataset.shelf });
    else boundary(button.dataset.edit ? 'edit shelf' : 'new shelf', { shelf: button.dataset.edit });
    close();
    shelfButton.focus();
  });
  popup.addEventListener('keydown', (event) => {
    const buttons = [...popup.querySelectorAll('button')],
      index = buttons.indexOf(document.activeElement);
    if (['ArrowUp', 'ArrowDown'].includes(event.key)) {
      event.preventDefault();
      buttons[
        (index + (event.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length
      ].focus();
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
      shelfButton.focus();
    }
  });
  document.addEventListener('pointerdown', (event) => {
    if (!event.target.closest('#shelves,#shelf-name')) close();
  });
  let startX;
  document
    .querySelector('#projects')
    .addEventListener('pointerdown', (event) => (startX = event.clientX));
  document.querySelector('#projects').addEventListener('pointerup', (event) => {
    if (startX !== undefined && Math.abs(event.clientX - startX) > 70) {
      step(event.clientX < startX ? 1 : -1);
      event.preventDefault();
    }
    startX = undefined;
  });
  let wheelTotal = 0,
    wheelTimer;
  document.querySelector('#projects').addEventListener(
    'wheel',
    (event) => {
      if (Math.abs(event.deltaX) < Math.abs(event.deltaY)) return;
      event.preventDefault();
      wheelTotal += event.deltaX;
      clearTimeout(wheelTimer);
      wheelTimer = setTimeout(() => (wheelTotal = 0), 150);
      if (Math.abs(wheelTotal) > 60) {
        step(wheelTotal > 0 ? 1 : -1);
        wheelTotal = 0;
      }
    },
    { passive: false },
  );
  subscribe(render);
  render();
}
