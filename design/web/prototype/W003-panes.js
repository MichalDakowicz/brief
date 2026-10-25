import { stage, state, status } from './W003-model.js';
import { render, openTab, collapse, split, closePane } from './W003-layout.js';
import './W003-keyboard.js';
let dragged;
stage.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) return;
  const index = Number(button.dataset.pane || button.closest('.pane')?.dataset.pane || 0);
  if (button.dataset.tab) {
    openTab(index, button.dataset.tab);
    render();
    stage.querySelector(`[data-tab="${button.dataset.tab}"]`)?.focus();
  }
  if (button.dataset.pick) {
    openTab(index, button.dataset.pick);
    render();
  }
  if (button.dataset.close) {
    const pane = state.panes[index];
    pane.tabs = pane.tabs.filter((id) => id !== button.dataset.close);
    if (pane.active === button.dataset.close) pane.active = pane.tabs[0];
    if (!pane.tabs.length && state.panes.length > 1) closePane(index);
    else render();
  }
  const action = button.dataset.action;
  if (action === 'split') split(index);
  if (action === 'close-pane') closePane(index);
  if (action === 'follow') {
    state.follow = !state.follow;
    render();
  }
  if (action === 'swap') {
    const other = index ? index - 1 : 1;
    [state.panes[index], state.panes[other]] = [state.panes[other], state.panes[index]];
    render();
  }
  if (action === 'figures') {
    state.figures = !state.figures;
    document.querySelector('#figures-setting').checked = state.figures;
    render();
  }
  if (action === 'dump') {
    openTab(index, 'dump', false);
    render();
  }
  if (action === 'new-chat') {
    stage.dispatchEvent(
      new CustomEvent('prototype:navigate', {
        bubbles: true,
        detail: { action: 'new-chat', pane: index },
      }),
    );
    status.textContent = 'new chat · W702';
  }
});
stage.addEventListener('dragstart', (event) => {
  const tab = event.target.closest('[data-drag]');
  if (!tab) return;
  dragged = { id: tab.dataset.drag, from: Number(tab.dataset.pane) };
  event.dataTransfer.setData('text/plain', dragged.id);
  tab.classList.add('drag');
});
stage.addEventListener('dragover', (event) => {
  const pane = event.target.closest('.pane');
  if (!pane || !dragged || Number(pane.dataset.pane) === dragged.from) return;
  event.preventDefault();
  stage.querySelectorAll('.landing').forEach((element) => element.classList.remove('landing'));
  pane.classList.add('landing');
});
stage.addEventListener('drop', (event) => {
  const pane = event.target.closest('.pane');
  if (!pane || !dragged) return;
  event.preventDefault();
  const to = Number(pane.dataset.pane);
  if (to !== dragged.from) {
    const from = state.panes[dragged.from];
    from.tabs = from.tabs.filter((id) => id !== dragged.id);
    if (from.active === dragged.id) from.active = from.tabs[0];
    openTab(to, dragged.id, false);
    if (!from.tabs.length) state.panes.splice(dragged.from, 1);
  }
  dragged = null;
  render();
});
stage.addEventListener('dragend', () => {
  dragged = null;
  stage
    .querySelectorAll('.drag, .landing')
    .forEach((element) => element.classList.remove('drag', 'landing'));
});
document.querySelector('#tabs-setting').addEventListener('change', (event) => {
  state.showTabs = event.target.checked;
  render();
});
document.querySelector('#figures-setting').addEventListener('change', (event) => {
  state.figures = event.target.checked;
  render();
});
document.querySelector('#activity').addEventListener('change', (event) => {
  state.activity = event.target.value;
  render();
});
window.addEventListener('resize', () => {
  if (innerWidth < 1024 && state.panes.length > 1) collapse();
  if (innerWidth < 1440 && state.panes.length > 2) {
    const preview = state.panes.pop();
    state.panes[1].tabs.push(...preview.tabs);
  }
  render();
});
render();
