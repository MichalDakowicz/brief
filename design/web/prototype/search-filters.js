import {
  $,
  $$,
  text,
  state,
  fragment,
  button,
  candidates,
  matches,
  announce,
  sets,
  queryWords,
} from './search-model.js';
import { corpusMatches } from './search-corpus.js';
import { render } from './search-view.js';

let active = null,
  anchor = null,
  draft = [];
const typeValues = ['briefs', 'chats', 'debriefs', 'docs'];
function itemLabel(node) {
  const label = [...node.children]
    .filter((child) => child.tagName === 'SPAN' && !child.matches('.bx, .pi'))
    .at(-1);
  return label
    ? [...label.childNodes]
        .filter((child) => child.nodeType === Node.TEXT_NODE)
        .map((child) => child.textContent)
        .join('')
        .trim()
    : text(node);
}
export function closeFilters(focus = false) {
  $('#search-popover').hidden = true;
  delete $('#search-popover').dataset.filter;
  anchor?.setAttribute('aria-expanded', 'false');
  if (focus) anchor?.focus();
  active = null;
}
function paint() {
  $$('#search-popover .it').forEach((node) => {
    const value = node.dataset.value;
    node.classList.toggle('on', draft.includes(value));
    node.setAttribute('aria-selected', draft.includes(value));
  });
}
function apply({ close = true, sole = null } = {}) {
  if (active === 'sort') {
    state.sort = sole || draft[0];
    localStorage.setItem('brief.search.order', state.sort);
  } else if (active === 'time') state.time = sole || draft[0] || '';
  else state[active] = sole ? [sole] : draft.filter(Boolean);
  if (active === 'from') {
    state.extended = true;
    if (state.from.length === 4) state.from = [];
  }
  if (active === 'project' && state.project.includes('everywhere')) state.project = [];
  state.selected.clear();
  state.ring = 0;
  render();
  if (close) closeFilters(true);
}
export function openFilter(key, target) {
  if (active === key && !$('#search-popover').hidden) return closeFilters(true);
  closeFilters();
  active = key;
  anchor = target;
  const host = $('#search-popover');
  host.replaceChildren(fragment(`popover-${key === 'status' ? 'state' : key}`));
  host.dataset.filter = key;
  const popup = $('.pp10w', host);
  popup.removeAttribute('style');
  popup.style.width =
    key === 'project' ? '290px' : key === 'from' ? '300px' : key === 'time' ? '280px' : '260px';
  host.hidden = false;
  const box = target.getBoundingClientRect();
  host.style.left = `${Math.max(8, Math.min(box.left, innerWidth - parseInt(popup.style.width) - 12))}px`;
  host.style.top = `${Math.min(box.bottom + 8, innerHeight - 160)}px`;
  target.setAttribute('aria-expanded', 'true');
  const current = state[key];
  draft =
    key === 'sort'
      ? [state.sort]
      : key === 'time'
        ? [state.time || 'any time']
        : key === 'from'
          ? current.length
            ? [...current]
            : [...typeValues]
          : [...current];
  if (key === 'project' && !draft.length) draft = ['everywhere'];
  popup.setAttribute('role', 'listbox');
  popup.setAttribute('aria-label', `${key} choices`);
  popup.setAttribute('aria-multiselectable', ['kind', 'status', 'project', 'from'].includes(key));
  const rows = $$('.it', popup);
  rows.forEach((node, i) => {
    if ($('.sw9', node)) {
      const toggle = $('.sw9', node);
      button(toggle, 'leave the settled out');
      toggle.setAttribute('role', 'switch');
      toggle.onclick = (event) => {
        event.stopPropagation();
        const enabled = !toggle.classList.contains('on');
        toggle.classList.toggle('on', enabled);
        toggle.setAttribute('aria-checked', enabled);
        draft = enabled ? ['up next', 'on it', 'needs you', 'back'] : [];
        paint();
        apply({ close: false });
      };
      return;
    }
    node.classList.remove('fo');
    node.tabIndex = -1;
    node.setAttribute('role', 'option');
    const label = itemLabel(node);
    node.dataset.value = key === 'from' ? typeValues[i] : label;
    const counter = $(':scope > em', node);
    if (counter && key !== 'sort') {
      const value = node.dataset.value;
      const count = (key === 'from' ? corpusMatches(sets, queryWords()) : candidates())
        .filter((record) => matches(record, key))
        .filter((record) => {
          if (key === 'kind') return record.kind === value;
          if (key === 'project') return value === 'everywhere' || record.project === value;
          if (key === 'from') return record.type === value;
          if (key === 'status')
            return record.status === value || (value === 'up next' && record.status === 'open');
          const days = { today: 1, 'this week': 7, 'this month': 30, 'this year': 365 }[value];
          return !days || record.days <= days;
        }).length;
      counter.textContent = count || '—';
    }
    node.onclick = (event) => {
      if (key === 'sort' || key === 'time') {
        draft = [label === 'any time' ? '' : label];
        apply({ close: label !== 'between' });
        if (label === 'between') $('.tw input', popup).focus();
        return;
      }
      if (key === 'project' && !event.ctrlKey && !event.metaKey && event.detail !== 0) {
        apply({ sole: label === 'everywhere' ? 'everywhere' : label });
        return;
      }
      toggle(node.dataset.value);
      paint();
      apply({ close: false });
    };
  });
  const projectField = $('.fd10 > span', popup);
  if (projectField) {
    const input = document.createElement('input');
    input.placeholder = 'find a project';
    input.setAttribute('aria-label', 'Find a project');
    projectField.replaceWith(input);
    input.oninput = () =>
      rows.forEach((node) => {
        node.hidden = !node.dataset.value.includes(input.value.toLowerCase());
      });
  }
  $$('.tw > span', popup).forEach((node, i) => {
    const input = document.createElement('input');
    input.value = state[i ? 'before' : 'after'] || text(node);
    input.setAttribute('aria-label', i ? 'Before date' : 'After date');
    input.placeholder = 'dd.mm.yyyy';
    input.onchange = () => {
      if (!/^\d{1,2}\.\d{1,2}\.\d{4}$/.test(input.value)) {
        input.setCustomValidity('dd.mm.yyyy');
        input.reportValidity();
        return;
      }
      input.setCustomValidity('');
      state[i ? 'before' : 'after'] = input.value;
      state.time = 'between';
      render();
    };
    node.replaceChildren(input);
  });
  $$('.sg9 > span', popup).forEach((node) => {
    node.classList.toggle('on', text(node) === state.clock);
    button(node);
    node.onclick = () => {
      state.clock = text(node);
      $$('.sg9 > span', popup).forEach((child) => child.classList.toggle('on', child === node));
      render();
    };
  });
  paint();
  (rows.find((node) => node.classList.contains('on')) || rows[0])?.focus();
}
function toggle(value) {
  if (active === 'project') draft = draft.filter((item) => item !== 'everywhere');
  draft = draft.includes(value) ? draft.filter((item) => item !== value) : [...draft, value];
}
export function filterKeysEvent(event) {
  if ($('#search-popover').hidden) return false;
  const root = $('#search-popover'),
    nodes = $$('.it:not([hidden])', root),
    index = nodes.indexOf(document.activeElement);
  if (event.target.closest('.sg9') && event.key === 'Enter') return false;
  if (event.key === 'Escape') {
    event.preventDefault();
    closeFilters();
    $('#search-query').focus();
    return true;
  }
  if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
    event.preventDefault();
    const next =
      event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? nodes.length - 1
          : (index + (event.key === 'ArrowDown' ? 1 : -1) + nodes.length) % nodes.length;
    nodes[next]?.focus();
    return true;
  }
  if (event.key === ' ' && document.activeElement.matches('.it')) {
    event.preventDefault();
    toggle(document.activeElement.dataset.value);
    paint();
    apply({ close: false });
    return true;
  }
  if (event.key === 'Enter' && !event.target.matches('input')) {
    event.preventDefault();
    if (active === 'project' && document.activeElement.dataset.value)
      apply({ sole: document.activeElement.dataset.value });
    else if (['sort', 'time'].includes(active)) {
      draft = [document.activeElement.dataset.value];
      apply();
    } else apply();
    return true;
  }
  return false;
}
export function clearFilter(key) {
  closeFilters();
  state[key] = ['project', 'kind', 'status', 'from'].includes(key) ? [] : '';
  if (key === 'time') {
    state.before = '';
    state.after = '';
  }
  render();
  announce(`${key} filter cleared`);
}
export function wireFilterChips() {
  $('.fr10w').addEventListener('click', (event) => {
    const clear = event.target.closest('[data-clear]');
    if (clear) {
      clearFilter(clear.dataset.clear);
      return;
    }
    const chip = event.target.closest('.fc10w');
    if (chip) openFilter(chip.dataset.filter, chip);
  });
  $('.fr10w').addEventListener('keydown', (event) => {
    const clear = event.target.closest('[data-clear]');
    if (clear && ['Enter', ' '].includes(event.key)) {
      event.preventDefault();
      event.stopPropagation();
      clearFilter(clear.dataset.clear);
      return;
    }
    const chip = event.target.closest('.fc10w');
    if (!chip) return;
    if (['ArrowDown', 'Enter', ' '].includes(event.key)) {
      event.preventDefault();
      openFilter(chip.dataset.filter, chip);
    }
    if (event.key === 'Backspace') {
      event.preventDefault();
      clearFilter(chip.dataset.filter);
    }
    if (['ArrowLeft', 'ArrowRight'].includes(event.key)) {
      event.preventDefault();
      const chips = $$('.fc10w'),
        index = chips.indexOf(chip);
      chips[(index + (event.key === 'ArrowRight' ? 1 : -1) + chips.length) % chips.length].focus();
    }
  });
  document.addEventListener('pointerdown', (event) => {
    if (!event.target.closest('#search-popover, .fc10w, .cl10w .so')) closeFilters();
  });
}
