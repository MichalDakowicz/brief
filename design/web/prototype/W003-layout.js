import { stage, definitions, state, scrolls, save, icon, tool, fraction } from './W003-model.js';
import { view, empty } from './W003-views.js';
function render(newPane = -1) {
  stage
    .querySelectorAll('.view, .view *')
    .forEach((element) =>
      scrolls.set(element, { top: element.scrollTop, left: element.scrollLeft }),
    );
  const focused = document.activeElement?.dataset.tab;
  stage.classList.toggle('split', state.panes.length > 1);
  stage.style.gridTemplateColumns =
    state.panes.length === 2
      ? `${state.ratio}fr ${1 - state.ratio}fr`
      : state.panes.length === 3
        ? `${state.cuts[0]}fr ${state.cuts[1] - state.cuts[0]}fr ${1 - state.cuts[1]}fr`
        : 'minmax(0, 1fr)';
  stage.innerHTML = state.panes
    .map((pane, index) => {
      const active = definitions[pane.active];
      const tabs = pane.tabs
        .map((id) => {
          const tab = definitions[id],
            selected = id === pane.active;
          const linked = state.panes.some((candidate) =>
            candidate.tabs.includes(tab.chat || tab.brief),
          );
          return `<span class="tab-wrap${selected ? ' active' : ''}" draggable="true" data-drag="${id}" data-pane="${index}"><button role="tab" class="tab" id="tab-${id}" data-tab="${id}" data-pane="${index}" aria-selected="${selected}" tabindex="${selected ? 0 : -1}" aria-label="${tab.title}, ${tab.kind}${tab.kind === 'chat' && state.activity !== 'quiet' ? ', ' + state.activity : ''}" aria-controls="panel-${index}">${icon(tab.icon, 13)}<span class="name">${tab.title}</span>${linked && state.follow ? icon('link', 12, 'linked') : ''}${tab.kind === 'chat' && state.activity === 'running' ? icon('arcs', 12, 'spin') : ''}${(tab.kind === 'chat' && state.activity === 'waiting') || id === 'auth' ? '<span class="amber"></span>' : ''}</button>${selected ? `<button class="close-tab" data-close="${id}" data-pane="${index}" aria-label="Close tab: ${tab.title}, ${tab.kind}">${icon('x', 11)}</button>` : ''}</span>`;
        })
        .join('');
      return `<section class="pane${index === newPane ? ' new' : ''}" role="region" aria-label="${active ? active.title + ', ' + active.kind : 'new pane'}" data-pane="${index}"><header class="header"><div class="tablist" role="tablist" aria-label="Pane ${index + 1} tabs" ${!state.showTabs ? 'hidden' : ''}>${tabs || '<span class="meta">new pane</span>'}</div><div class="tools">${index > 0 && active?.kind !== 'preview' ? tool('follow', 'follow', 'link', index, `aria-pressed="${state.follow}"`) : ''}${tool('split', index === 0 ? 'split view · ctrl \\' : 'preview pane · 1440+', 'v-board', index, (index === 0 ? innerWidth < 1024 : innerWidth < 1440 || state.panes.length === 3) ? 'disabled' : '')}${state.panes.length > 1 ? tool('swap', 'swap', 'swap', index) + tool('close-pane', 'close the pane', 'x', index) : ''}</div></header><div class="body" id="panel-${index}" role="tabpanel" ${pane.active ? `aria-labelledby="tab-${pane.active}"` : 'aria-label="new pane"'}>${pane.active ? '' : empty(index)}</div></section>`;
    })
    .join('');
  state.panes.forEach((pane, index) => {
    if (pane.active) {
      const element = view(pane.active);
      stage.querySelector(`#panel-${index}`).append(element);
      [element, ...element.querySelectorAll('*')].forEach((child) => {
        const saved = scrolls.get(child);
        if (saved) {
          child.scrollTop = saved.top;
          child.scrollLeft = saved.left;
        }
      });
    }
  });
  stage.querySelectorAll('.figures').forEach((element) => {
    element.hidden = !state.figures;
    element.style.width = `${state.figureWidth}px`;
  });
  for (let index = 0; index < state.panes.length - 1; index++) {
    const value = state.panes.length === 2 ? state.ratio : state.cuts[index];
    stage.insertAdjacentHTML(
      'beforeend',
      `<div class="divider" role="slider" aria-label="Pane divider ${index + 1}" aria-valuemin="25" aria-valuemax="75" aria-valuenow="${Math.round(value * 100)}" tabindex="0" data-divider="${index}" style="left:${value * 100}%"><span class="handle">${fraction(value)}</span></div>`,
    );
  }
  if (focused) stage.querySelector(`[data-tab="${focused}"]`)?.focus({ preventScroll: true });
  history.replaceState(
    null,
    '',
    '#' +
      new URLSearchParams({ panes: state.panes.map((pane) => pane.active || 'empty').join('+') }),
  );
  save();
}
function openTab(index, id, follow = true) {
  const pane = state.panes[index];
  state.panes.forEach((other) => {
    if (other !== pane && other.tabs.includes(id)) {
      other.tabs = other.tabs.filter((tab) => tab !== id);
      if (other.active === id) other.active = other.tabs[0];
    }
  });
  if (!pane.tabs.includes(id)) pane.tabs.push(id);
  pane.active = id;
  if (follow && state.follow && index === 0 && state.panes.length > 1 && definitions[id].chat)
    openTab(1, definitions[id].chat, false);
}
function collapse() {
  state.panes = [
    {
      tabs: [...new Set(state.panes.flatMap((pane) => pane.tabs))],
      active: state.panes[0].active || state.panes[1]?.active,
    },
  ];
}
function split(index = 0) {
  const previousCount = state.panes.length;
  if (innerWidth < 1024) return;
  if (index > 0) {
    if (innerWidth >= 1440 && state.panes.length === 2)
      state.panes.push({ tabs: ['preview'], active: 'preview' });
  } else if (state.panes.length > 1) collapse();
  else {
    const left = state.panes[0];
    const chats = left.tabs.filter((id) => definitions[id].kind === 'chat');
    left.tabs = left.tabs.filter((id) => !chats.includes(id));
    left.active = left.tabs.includes(left.active) ? left.active : left.tabs[0];
    state.panes.push({ tabs: chats, active: chats[0] });
  }
  render(state.panes.length > previousCount ? state.panes.length - 1 : -1);
}
function closePane(index) {
  state.panes.splice(index, 1);
  if (!state.panes.length) state.panes.push({ tabs: [], active: null });
  render();
}

export { render, openTab, collapse, split, closePane };
