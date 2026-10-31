import { svg, rowNode } from './search-rows.js';
export { svg } from './search-rows.js';
import {
  $,
  $$,
  text,
  state,
  fragment,
  button,
  results,
  candidates,
  sourceSet,
  hasFilters,
  announce,
  saveURL,
  sets,
  queryWords,
} from './search-model.js';

export const filterKeys = ['project', 'kind', 'status', 'time', 'from'];
export const filterDefaults = ['everywhere', 'any kind', 'any state', 'any time', 'all of it'];
export function updateChips() {
  $$('.fc10w').forEach((chip, index) => {
    const key = filterKeys[index],
      values = state[key];
    const label = Array.isArray(values)
      ? values.map((value) => (key === 'from' && value === 'docs' ? 'docs and pictures' : value)).join(', ')
      : values;
    chip.dataset.filter = key;
    chip.classList.toggle('on', Boolean(label));
    chip.replaceChildren();
    if (key === 'project') chip.append(svg('proj', 13, '#9B9FA6'));
    if (key === 'from') chip.append(svg('p-layers', 13, '#9B9FA6'));
    chip.append(document.createTextNode(label || filterDefaults[index]));
    if (label) {
      const clear = document.createElement('span');
      clear.dataset.clear = key;
      button(clear, `Remove ${key} filter`);
      clear.append(svg('x', 12, '#9B9FA6'));
      chip.append(clear);
    } else chip.append(svg('chevd', 12, '#9B9FA6'));
    button(chip, `${key}: ${label || filterDefaults[index]}`);
    chip.setAttribute('aria-haspopup', 'listbox');
    chip.setAttribute(
      'aria-expanded',
      !$('#search-popover').hidden && $('#search-popover').dataset.filter === key,
    );
  });
  const ask = $('.ak10w');
  ask.replaceChildren(
    svg('p-spark', 13, '#A3E635'),
    document.createTextNode(state.mode === 'search' ? 'rather ask?' : 'rather search?'),
  );
  button(ask);
  ask.classList.toggle('on', /\?$/.test(state.query));
}
function showRecent(root) {
  root.append(fragment('recent'));
  if (state.recent) {
    const group = $('.sec2', root),
      template = $('.rcw10', group).cloneNode(true);
    $$('.rcw10', group).forEach((node) => node.remove());
    state.recent.forEach((item) => {
      const node = template.cloneNode(true);
      $(':scope > span', node).textContent = item.query;
      $('em', node).textContent = item.project.length ? `in ${item.project.join(', ')}` : 'everywhere';
      group.append(node);
    });
  }
  $$('.rcw10', root).forEach((node) => {
    node.classList.remove('hv');
    button(node, `Search ${text($(':scope > span', node))}`);
  });
  $$('.rcw10 .x', root).forEach((node) => button(node, 'forget it'));
  button($('.lh10w .r', root), 'clear all');
}
function showEmpty(root) {
  root.append(fragment(state.project.length ? 'empty-project' : 'empty'));
  $$('.em10', root).forEach((node) => {
    // Source copy names the current scope and query without interpreting markup.
    const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT),
      leaves = [];
    while (walker.nextNode()) leaves.push(walker.currentNode);
    leaves.forEach((leaf) => {
      leaf.textContent = leaf.textContent
        .replaceAll('redirct auth', state.query)
        .replaceAll('in brief', `in ${state.project.join(', ')}`);
    });
  });
  $$('.em10 .bt10w', root).forEach((node) => button(node));
}
export function render({ url = true } = {}) {
  $('#search-query').value = state.query;
  $('.sfw10 .cx').hidden = !state.query;
  $('.sfw10 .kc2').textContent = document.activeElement.id === 'search-query' ? 'esc' : '/';
  $('#search-title').textContent =
    `${state.mode === 'search' ? 'search' : 'ask'}${state.query ? ` · ${state.query}` : ''}`;
  document.title = `${$('#search-title').textContent} · brief`;
  updateChips();
  const root = $('#search-results');
  $('#search-footer').replaceChildren(
    fragment(
      state.mode !== 'search'
        ? 'footer-answer'
        : document.body.classList.contains('search-split')
          ? 'footer-split'
          : 'footer',
    ),
  );
  root.replaceChildren();
  const rows = results();
  state.ring = Math.min(Math.max(state.ring, 0), Math.max(rows.length - 1, 0));
  if (state.mode !== 'search') root.append(fragment(state.mode));
  else if (!state.query && !hasFilters()) showRecent(root);
  else if (!rows.length) showEmpty(root);
  else {
    const body = document.createElement('div');
    body.className = 'rs10w';
    body.id = 'search-list';
    body.setAttribute('role', 'listbox');
    body.setAttribute('aria-label', 'Search results');
    body.setAttribute('aria-multiselectable', 'true');
    let section, last;
    if (sourceSet() === 'solar' && !state.project.length && !state.kind.length) {
      const project = $('.sec2', fragment('solar'));
      body.append(project);
      button($('.rcw10', project), 'open solar project');
    }
    rows.forEach((record, index) => {
      const flat = ['newest first', 'oldest first'].includes(state.sort);
      const key = flat ? '' : state.sort === 'grouped by kind' ? record.kind : record.project;
      if (!section || key !== last) {
        section = document.createElement('div');
        section.className = 'sec2';
        last = key;
        if (!flat) {
          const template = document.createElement('template');
          template.innerHTML =
            [...sets.values()].flat().find((item) => item.nativeProject === key)?.heading || record.heading;
          const head = template.content.firstElementChild;
          $('.c', head).textContent = rows.filter(
            (row) => (state.sort === 'grouped by kind' ? row.kind : row.project) === key,
          ).length;
          const label = [...head.children].find((node) => node.tagName === 'SPAN' && !node.className);
          label.textContent = key;
          $('.op10', head)?.remove();
          if (state.sort === 'grouped by kind')
            head.firstElementChild.replaceWith(svg(`k-${key}`, 15, '#9B9FA6'));
          const only = document.createElement('span');
          only.className = 'op10';
          only.textContent = 'only here';
          only.dataset.scope = key;
          button(only, `only ${key}`);
          head.append(only);
          section.append(head);
        }
        body.append(section);
      }
      const node = rowNode(record, index);
      if (flat) {
        const project = document.createElement('span');
        project.textContent = `${record.project} · `;
        $('.m', node).prepend(project);
      }
      section.append(node);
    });
    root.append(body);
  }
  renderCount(rows);
  $('#search-query').setAttribute(
    'aria-expanded',
    rows.length > 0 && state.mode === 'search' && Boolean(state.query || hasFilters()),
  );
  $('#search-query').setAttribute('aria-activedescendant', $(`#search-result-${state.ring}`)?.id || '');
  $('#search-results').setAttribute('aria-live', state.mode === 'search' ? 'off' : 'polite');
  const bulk = $('#search-bulk');
  bulk.hidden = !state.selected.size || state.mode !== 'search';
  bulk.setAttribute('aria-label', `${state.selected.size} picked search results`);
  const count = $('.hbar2 .cnt', bulk);
  count.replaceChildren(svg('x', 14, '#C8CBD0'), document.createTextNode(state.selected.size));
  $$('.hbar2 [aria-label]', bulk).forEach((node) => button(node, node.getAttribute('aria-label')));
  $$('.an10w .bt10w, .an10w .s, .n10w, .rd10w .stop, .an10w .bt8', root).forEach((node) => button(node));
  if (url) saveURL();
  announce(text($('.cl10w .ct')));
  document.dispatchEvent(new Event('search:render'));
}
function renderCount(rows) {
  const count = $('.cl10w .ct');
  count.replaceChildren();
  let label = state.query || hasFilters() ? `${rows.length} matches` : 'type to search';
  if (!rows.length && state.query)
    label = state.project.length ? `nothing in ${state.project.join(', ')}` : 'nothing yet';
  if (state.mode !== 'search') label = 'it read 9 matches: briefs, lines, chats, debriefs · no code';
  else if (!hasFilters() && /^(redirect|redir)$/.test(queryWords()))
    label = state.extended ? '13 matches · briefs, chats, debriefs, docs' : '7 matches · archived included';
  else if (state.query === 'callback' && !hasFilters()) label = '4 briefs · 7 lines';
  else if (sourceSet() === 'fuzzy' && !hasFilters())
    label = '2 matches · 3 close ones, underlined · quotes for exact words';
  else if (sourceSet() === 'solar' && !hasFilters()) label = '1 project · 2 briefs';
  else if (state.query === 'redirct' && !state.exactTypo) label = 'nothing for redirct · showing redirect · ';
  else if (hasFilters())
    label = state.query
      ? `${rows.length} of ${sourceSet() === 'redirect' ? 7 : candidates().length} · clear them`
      : `${rows.length} briefs · no words, just the filter`;
  if (state.selected.size)
    label = `${state.selected.size} picked · from ${new Set(rows.filter((row) => state.selected.has(row.id)).map((row) => row.project)).size} places`;
  count.textContent = label;
  if (state.query === 'redirct' && !state.exactTypo) {
    const exact = document.createElement('span');
    exact.dataset.action = 'exact';
    exact.textContent = 'search redirct anyway';
    button(exact);
    count.append(exact);
  }
  if (hasFilters()) {
    button(count, 'clear filters');
    count.dataset.action = 'clear-filters';
  } else {
    delete count.dataset.action;
    count.removeAttribute('role');
    count.removeAttribute('aria-label');
    count.tabIndex = -1;
  }
  $('.cl10w .so').replaceChildren(
    document.createTextNode(
      state.sort === 'grouped by project · best first' ? 'grouped · best first' : state.sort,
    ),
    svg('chevd', 12, '#9B9FA6'),
  );
  button($('.cl10w .so'), 'Result order');
  $('.cl10w .so').hidden =
    state.mode !== 'search' || (!rows.length && Boolean(state.query)) || (!state.query && !hasFilters());
  $('#search-syntax-link').hidden = !state.query || state.mode !== 'search';
}
