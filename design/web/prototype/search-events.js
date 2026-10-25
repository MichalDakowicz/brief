import { $, $$, text, state, results, hasFilters, sourceSet, boundary, readURL } from './search-model.js';
import { render, filterKeys } from './search-view.js';
import { openFilter, closeFilters, filterKeysEvent } from './search-filters.js';
import { consumeTokens, suggestions, suggestionKeys, syntaxHelp } from './search-query.js';
import { ask, stopAnswer } from './search-answer.js';
import { select, menu, capture, undoLast } from './search-selection.js';
import { showPane, closePane, followRing } from './search-panes.js';

function clearAll() {
  for (const key of filterKeys) state[key] = ['time'].includes(key) ? '' : [];
  state.before = '';
  state.after = '';
  render();
}
function focusRow(index, range = false) {
  const rows = results();
  if (!rows.length) return;
  state.ring = Math.min(Math.max(index, 0), rows.length - 1);
  if (range) select(state.ring, true);
  else render();
  $(`#search-result-${state.ring}`)?.focus();
  followRing();
}
function rememberRecentDOM() {
  state.recent = $$('#search-results .rcw10').map((node) => ({
    query: text($(':scope > span', node)),
    project: text($('em', node)).startsWith('in ') ? [text($('em', node)).slice(3)] : [],
  }));
  localStorage.setItem('brief.search.recent', JSON.stringify(state.recent));
}
export function wireEvents() {
  $('#search-query').addEventListener('focus', () => {
    $('.sfw10 .kc2').textContent = 'esc';
  });
  $('#search-query').addEventListener('blur', () => {
    $('.sfw10 .kc2').textContent = '/';
  });
  $('#search-query').addEventListener('input', (event) => {
    const value = event.target.value;
    if (state.mode !== 'search') stopAnswer();
    consumeTokens(value);
    state.selected.clear();
    closeFilters();
    render();
    $('#search-results').scrollTop = 0;
    suggestions();
  });
  $('.sfw10 .cx').addEventListener('click', () => {
    state.query = '';
    state.ring = 0;
    render();
    $('#search-query').focus();
  });
  $('.cl10w .so').addEventListener('click', (event) => openFilter('sort', event.currentTarget));
  $('#search-results').addEventListener('click', (event) => {
    if (state.mode !== 'search') return;
    const scope = event.target.closest('[data-scope]');
    if (scope) {
      state[state.sort === 'grouped by kind' ? 'kind' : 'project'] = [scope.dataset.scope];
      render();
      return;
    }
    const recent = event.target.closest('.rcw10');
    if (recent) {
      if (recent.classList.contains('fr')) {
        boundary('open project', { project: 'solar' });
        return;
      }
      if (event.target.closest('.x')) {
        recent.remove();
        rememberRecentDOM();
        render();
        return;
      }
      state.query = text($(':scope > span', recent));
      state.project = text($('em', recent)).startsWith('in ') ? [text($('em', recent)).slice(3)] : [];
      state.ring = 0;
      render();
      $('#search-query').focus();
      return;
    }
    if (event.target.closest('.lh10w .r')) {
      state.recent = [];
      localStorage.setItem('brief.search.recent', '[]');
      render();
      return;
    }
    const emptyAction = event.target.closest('.em10 .bt10w');
    if (emptyAction) {
      if (text(emptyAction) === 'search everywhere') {
        state.project = [];
        render();
      } else capture();
      return;
    }
    const row = event.target.closest('.br');
    if (!row) return;
    const index = +row.dataset.index,
      record = results()[index];
    const action = event.target.closest('[data-action]')?.dataset.action;
    if (action === 'pick' || event.shiftKey) select(index, event.shiftKey);
    else if (action === 'lines') {
      if (state.expanded.has(record.id)) state.expanded.delete(record.id);
      else state.expanded.add(record.id);
      if ($$('.ln10', row).length < 2)
        boundary('matching lines beyond source excerpt', { title: record.title });
      render();
    } else if (action === 'send') boundary('send to agent', { title: record.title });
    else if (action === 'more') menu(event.target.closest('[data-action]'), [record]);
    else showPane(record, action === 'beside' || event.ctrlKey);
  });
  $('.cl10w').addEventListener('click', (event) => {
    const action = event.target.closest('[data-action]')?.dataset.action;
    if (action === 'exact') {
      state.exactTypo = true;
      render();
    }
    if (action === 'clear-filters') clearAll();
    if (action === 'syntax') syntaxHelp();
  });
  $('#search-results').addEventListener('contextmenu', (event) => {
    const row = event.target.closest('.br');
    if (!row) return;
    event.preventDefault();
    menu(row, [results()[+row.dataset.index]]);
  });
  document.addEventListener('keydown', (event) => {
    if ($('#confirm').open || !$('#search-menu').hidden) return;
    if (suggestionKeys(event) || filterKeysEvent(event)) return;
    const typing = event.target.matches('input, textarea, [contenteditable]');
    if (event.ctrlKey && event.key.toLowerCase() === 'z' && !typing) {
      event.preventDefault();
      undoLast();
      return;
    }
    if (event.altKey && event.key === 'Enter') {
      event.preventDefault();
      state.mode === 'search' ? ask() : stopAnswer();
      return;
    }
    if (state.mode !== 'search') {
      if (event.key === 'Enter' && event.target.id === 'search-query') {
        event.preventDefault();
        ask({ throughKey: state.mode === 'offline' });
        return;
      }
      if (event.target.matches('[role="button"], [role="link"]') && ['Enter', ' '].includes(event.key)) {
        event.preventDefault();
        event.target.click();
        return;
      }
      if (event.key === 'Escape') {
        event.preventDefault();
        stopAnswer();
      }
      if (/^[1-9]$/.test(event.key) && !typing) $$('.src10w .s')[+event.key - 1]?.click();
      if (event.key === 'Enter' && state.mode === 'offline' && !typing) ask({ throughKey: true });
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      if (state.selected.size) {
        state.selected.clear();
        render();
      } else if (state.query) {
        state.query = '';
        render();
        $('#search-query').focus();
      } else if (hasFilters()) clearAll();
      else boundary('leave search');
      return;
    }
    if (event.key === '/' && !typing) {
      event.preventDefault();
      $('#search-query').focus();
      return;
    }
    if (event.ctrlKey && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      boundary('palette · W002');
      return;
    }
    const queryField = event.target.id === 'search-query';
    if (queryField && event.key === 'Backspace' && !state.query && hasFilters()) {
      const key = [...filterKeys].reverse().find((key) => state[key].length);
      const value = Array.isArray(state[key]) ? state[key].pop() : state[key];
      if (!Array.isArray(state[key])) state[key] = '';
      state.query = `${{ project: 'in', status: 'is', time: state.clock }[key] || key}:${String(value).replaceAll(' ', '-')}`;
      event.preventDefault();
      render();
      suggestions();
      return;
    }
    if (queryField && event.key === 'Tab' && consumeTokens(state.query, true)) {
      event.preventDefault();
      render();
      return;
    }
    if (queryField && event.key === 'ArrowDown') {
      event.preventDefault();
      if ((!state.query && !hasFilters()) || sourceSet() === 'solar') $('.rcw10')?.focus();
      else focusRow(0);
      return;
    }
    const recent = event.target.closest('.rcw10');
    if (recent && ['ArrowUp', 'ArrowDown'].includes(event.key)) {
      event.preventDefault();
      const recents = $$('.rcw10'),
        index = recents.indexOf(recent);
      if (recent.classList.contains('fr') && event.key === 'ArrowDown') focusRow(0);
      else recents[(index + (event.key === 'ArrowDown' ? 1 : -1) + recents.length) % recents.length]?.focus();
      return;
    }
    const row = event.target.closest('.br');
    if (row && ['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
      event.preventDefault();
      focusRow(
        event.key === 'Home'
          ? 0
          : event.key === 'End'
            ? results().length - 1
            : +row.dataset.index + (event.key === 'ArrowDown' ? 1 : -1),
        event.shiftKey,
      );
      return;
    }
    if (row && ['ArrowRight', 'ArrowLeft'].includes(event.key)) {
      event.preventDefault();
      const record = results()[+row.dataset.index];
      if (event.key === 'ArrowRight') state.expanded.add(record.id);
      else state.expanded.delete(record.id);
      render();
      $(`#search-result-${state.ring}`)?.focus();
      return;
    }
    if (row && event.key.toLowerCase() === 'x') {
      event.preventDefault();
      select(+row.dataset.index, event.shiftKey);
      return;
    }
    if (event.key === 'Enter' && (queryField || (row && event.target === row))) {
      event.preventDefault();
      if (!state.query && !hasFilters()) return;
      if (!results().length) capture();
      else if (sourceSet() === 'solar' && queryField) boundary('open project', { project: 'solar' });
      else showPane(results()[state.ring], event.ctrlKey);
      return;
    }
    if (
      event.target.matches('[role="button"], [role="link"]') &&
      ['Enter', ' '].includes(event.key) &&
      !event.target.closest('.fc10w')
    ) {
      event.preventDefault();
      event.target.click();
    }
  });
  document.addEventListener('pointerdown', (event) => {
    if (!event.target.closest('#search-suggestions, #search-query, [data-action="syntax"]'))
      $('#search-suggestions').hidden = true;
  });
  window.addEventListener('popstate', (event) => {
    closePane(false);
    readURL();
    render({ url: false });
    $('#search-results').scrollTop = event.state?.scroll || 0;
    const id = new URLSearchParams(location.search).get('open');
    if (id)
      showPane(
        results().find((row) => row.id === id),
        false,
        false,
      );
  });
}
