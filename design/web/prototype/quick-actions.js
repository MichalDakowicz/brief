import { $, state, boundary } from './quick-model.js';
import { renderBackground, update } from './quick-view.js';
import { saveDraft, openQuick, closeQuick } from './quick-session.js';
import { submit, undoLast, hasUndo, pauseToast, resumeToast } from './quick-submit.js';
export { saveDraft, openQuick, closeQuick } from './quick-session.js';
export { submit, connection } from './quick-submit.js';
export function chooseChip(node, additive = false) {
  const group = node.closest('[data-group]');
  if (group.dataset.group === 'kind') state.kind = node.dataset.value;
  else {
    const value = node.dataset.value;
    if (value === 'to brief') state.projects = [];
    else if (additive)
      state.projects = state.projects.includes(value)
        ? state.projects.filter((project) => project !== value)
        : [...state.projects, value];
    else state.projects = [value];
  }
  update();
  saveDraft();
  node.focus();
}
export function wireActions() {
  $('#quick').addEventListener('input', (event) => {
    if (event.target.id === 'quick-editor') {
      state.text = event.target.value;
      update();
      saveDraft();
    }
  });
  $('#quick').addEventListener('click', (event) => {
    const chip = event.target.closest('[data-group] .chp');
    if (chip) return chooseChip(chip, event.ctrlKey || event.metaKey || event.shiftKey);
    const mode = event.target.closest('[data-mode]');
    if (mode) {
      state.mode = mode.dataset.mode;
      update();
      saveDraft();
    }
    if (event.target.closest('.hd .r')) closeQuick();
    if (event.target.closest('.hr .drop')) submit();
    if (event.target.closest('.sh')) boundary('shelf picker · W202');
  });
  $('#quick').addEventListener('cancel', (event) => {
    event.preventDefault();
    closeQuick();
  });
  $('#quick').addEventListener('keydown', (event) => {
    const grouping = event.target.closest('[data-mode]');
    if (grouping && ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
      event.preventDefault();
      state.mode =
        event.key === 'Home' ? 'one' : event.key === 'End' ? 'each' : state.mode === 'one' ? 'each' : 'one';
      update();
      saveDraft();
      $(`[data-mode="${state.mode}"]`).focus();
      return;
    }
    const chip = event.target.closest('[data-group] .chp');
    if (chip) {
      const items = [...chip.parentElement.children],
        index = items.indexOf(chip);
      if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
        event.preventDefault();
        items[
          event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? items.length - 1
              : (index + (event.key === 'ArrowRight' ? 1 : -1) + items.length) % items.length
        ].focus();
        return;
      }
      if (event.key === ' ' || event.key === 'Enter') {
        event.preventDefault();
        chooseChip(chip, event.ctrlKey || event.shiftKey);
        return;
      }
    }
    if (event.key === 'Tab' && !event.shiftKey && event.target.id === 'quick-editor') {
      event.preventDefault();
      const group = $('[data-group="project"]');
      ($('.on', group) || group.firstElementChild).focus();
    }
    if (event.key === 'Enter' && !event.shiftKey && event.target.id === 'quick-editor') {
      event.preventDefault();
      submit();
    }
    if (event.altKey && ['1', '2'].includes(event.key) && state.files.length > 1) {
      event.preventDefault();
      state.mode = event.key === '2' ? 'each' : 'one';
      update();
      saveDraft();
    }
  });
  document.addEventListener('keydown', (event) => {
    if ($('#crop').open) return;
    const typing = event.target.matches('input, textarea, [contenteditable]');
    if (
      !typing &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey &&
      event.shiftKey &&
      event.key.toLowerCase() === 'n'
    ) {
      event.preventDefault();
      openQuick();
    }
    if (
      !typing &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey &&
      !event.shiftKey &&
      event.key.toLowerCase() === 'n'
    ) {
      event.preventDefault();
      location.href = 'W201-dump-field.html';
    }
    if (!typing && event.ctrlKey && event.key.toLowerCase() === 'b') {
      event.preventDefault();
      if (innerWidth < 1024) return;
      state.wide = !state.wide;
      renderBackground();
    }
    if (!typing && (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z' && hasUndo()) {
      event.preventDefault();
      undoLast();
    }
    if (
      event.target.matches('[role="button"], [role="radio"]') &&
      !event.target.closest('[data-group]') &&
      ['Enter', ' '].includes(event.key)
    ) {
      event.preventDefault();
      event.target.click();
    }
  });
  $('#quick-rail').addEventListener('click', (event) => {
    const nav = event.target.closest('[data-nav]')?.dataset.nav;
    if (nav === 'quick' || nav === 'mnorm') openQuick();
    else if (nav === 'today') {
      state.context = 'inbox';
      state.projects = [];
      renderBackground();
    } else if (nav === 'proj') {
      state.context = 'brief';
      state.projects = ['brief'];
      renderBackground();
    } else if (event.target.closest('.mk1, .hd1')) {
      if (innerWidth < 1024) return;
      state.wide = !state.wide;
      renderBackground();
    } else if (nav) boundary(`${nav} · navigation`);
  });
  $('#quick-background').addEventListener('click', (event) => {
    if (event.target.closest('[data-nav="quick"]')) openQuick();
  });
  $('#quick-toast').addEventListener('pointerenter', pauseToast);
  $('#quick-toast').addEventListener('pointerleave', resumeToast);
  $('#quick-toast').addEventListener('focusin', pauseToast);
  $('#quick-toast').addEventListener('focusout', resumeToast);
}
