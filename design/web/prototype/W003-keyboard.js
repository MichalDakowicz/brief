import { stage, state, save } from './W003-model.js';
import { render, openTab, split } from './W003-layout.js';
import { setRatio } from './W003-resize.js';
document.addEventListener('keydown', (event) => {
  if (event.isComposing) return;
  if ((event.ctrlKey || event.metaKey) && event.key === '\\') {
    event.preventDefault();
    split();
  }
  const pane = event.target.closest('.pane');
  if ((event.ctrlKey || event.metaKey) && ['PageUp', 'PageDown'].includes(event.key) && pane) {
    event.preventDefault();
    const index = Number(pane.dataset.pane),
      item = state.panes[index];
    const next =
      (item.tabs.indexOf(item.active) + (event.key === 'PageDown' ? 1 : -1) + item.tabs.length) %
      item.tabs.length;
    if (item.tabs.length) {
      openTab(index, item.tabs[next]);
      render();
      stage.querySelector(`[data-tab="${item.active}"]`)?.focus();
    }
  }
  if (event.target.closest('textarea, input, select, [contenteditable="true"]')) return;
  const tab = event.target.closest('[role="tab"]');
  if (tab && ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
    event.preventDefault();
    const index = Number(tab.dataset.pane),
      paneState = state.panes[index];
    const current = paneState.tabs.indexOf(paneState.active);
    const next =
      event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? paneState.tabs.length - 1
          : (current + (event.key === 'ArrowRight' ? 1 : -1) + paneState.tabs.length) %
            paneState.tabs.length;
    openTab(index, paneState.tabs[next]);
    render();
    stage.querySelector('[data-tab="' + paneState.active + '"]')?.focus();
  }
  const slider = event.target.closest('[role="slider"]');
  if (slider && ['ArrowLeft', 'ArrowRight', 'Home'].includes(event.key)) {
    event.preventDefault();
    if (slider.classList.contains('figure-edge')) {
      state.figureWidth =
        event.key === 'Home'
          ? 300
          : Math.max(
              260,
              Math.min(440, state.figureWidth + (event.key === 'ArrowLeft' ? 20 : -20)),
            );
      slider.closest('.figures').style.width = `${state.figureWidth}px`;
      slider.setAttribute('aria-valuenow', state.figureWidth);
    } else {
      const current =
        state.panes.length === 2 ? state.ratio : state.cuts[Number(slider.dataset.divider)];
      const cuts = [1 / 3, 0.5, 2 / 3];
      const value =
        event.key === 'Home'
          ? state.panes.length === 2
            ? 0.5
            : (Number(slider.dataset.divider) + 1) / 3
          : event.key === 'ArrowLeft'
            ? [...cuts].reverse().find((cut) => cut < current - 0.01) || cuts[0]
            : cuts.find((cut) => cut > current + 0.01) || cuts[2];
      setRatio(value, slider);
    }
    save();
  }
});
