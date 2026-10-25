import { $, $$, state, load, fragment, button, readURL, announce } from './search-model.js';
import { render } from './search-view.js';
import { wireFilterChips } from './search-filters.js';
import { wireEvents } from './search-events.js';
import { wireAnswers, ask, stopAnswer } from './search-answer.js';
import { wireSelection } from './search-selection.js';
import { wirePanes } from './search-panes.js';
import { createQueryField } from './search-field.js';
import { wireMotion } from './search-motion.js';

async function init() {
  await load();
  $('#search-icons').append(fragment('icons'));
  $('#search-rail').append(fragment('rail'));
  $('#search-tabs').append(fragment('tabs'));
  $('#search-column').prepend(fragment('field'), fragment('filters'), fragment('count'));
  $('#search-footer').append(fragment('footer'));
  $('#search-bulk').append(fragment('bulk'));
  $('.wst .tab > span').id = 'search-title';
  const input = createQueryField();
  input.placeholder = 'search every brief, and every line under it';
  input.setAttribute('aria-label', 'Search every brief and line');
  input.setAttribute('role', 'combobox');
  input.setAttribute('aria-autocomplete', 'list');
  input.setAttribute('aria-controls', 'search-list');
  input.setAttribute('aria-expanded', 'false');
  input.autocomplete = 'off';
  input.spellcheck = false;
  $('.sfw10 .q').replaceWith(input);
  button($('.sfw10 .cx'), 'Clear search');
  const help = document.createElement('span');
  help.dataset.action = 'syntax';
  help.id = 'search-syntax-link';
  help.textContent = 'what you can type';
  button(help);
  $('.cl10w .so').before(help);
  wireFilterChips();
  wireEvents();
  wireAnswers();
  wireSelection();
  wirePanes();
  wireMotion();
  $('#search-simulation').addEventListener('change', (event) => {
    state.simulation = event.target.value;
    if (state.mode === 'offline' && state.simulation === 'online') ask({ throughKey: true });
    else if (state.simulation === 'offline' && state.mode !== 'search') {
      stopAnswer();
      state.mode = 'offline';
      render();
    }
  });
  $$('.rl [aria-label], .wst .x, .wst .tools > span').forEach((node) => {
    button(node, node.getAttribute('aria-label') || 'Close search tab');
    node.onclick = () => announce(`${node.getAttribute('aria-label')} · navigation boundary`);
  });
  readURL();
  if (!location.search && /W1002/.test(location.pathname)) {
    state.query = 'redirect';
    state.kind = ['glitch', 'idea'];
    state.time = 'this week';
  }
  if (!location.search && /W1003/.test(location.pathname)) {
    state.query = 'why does the redirect loop only happen on web?';
    state.mode = 'answer';
  }
  document.documentElement.dataset.motion = localStorage.getItem('brief.w001.motion') || 'system';
  render();
  input.focus();
}
init().catch((error) => {
  announce(error.message);
  console.error(error);
});
