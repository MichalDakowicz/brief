import { $, $$, state, fragment, button, announce, candidates } from './search-model.js';
import { render } from './search-view.js';
import { reducedMotion } from './search-motion.js';

const kinds = ['glitch', 'removal', 'idea', 'question', 'research', 'copy', 'design'];
const prefixes = {
  in: ['brief', 'solar', 'brief-web', 'to-brief', 'mathcoach', 'home-server'],
  kind: kinds,
  is: ['open', 'on-it', 'needs-you', 'back', 'done', 'parked', 'archive', 'settled'],
  changed: ['today', 'week', 'month', 'year'],
  made: ['today', 'week', 'month', 'year'],
  from: ['briefs', 'chats', 'debriefs', 'docs'],
  before: ['1.10.2026'],
  after: ['1.10.2026'],
};
export function typedFilter(prefix, raw) {
  const value = raw.toLowerCase().replaceAll('-', ' ');
  if (prefix === 'in') state.project = [...new Set([...state.project, value])];
  if (prefix === 'kind') state.kind = [...new Set([...state.kind, value])];
  if (prefix === 'is') state.status = [...new Set([...state.status, value === 'open' ? 'up next' : value])];
  if (['changed', 'made'].includes(prefix)) {
    state.clock = prefix;
    state.time = raw === 'today' ? 'today' : `this ${raw}`;
  }
  if (prefix === 'before' || prefix === 'after') {
    state[prefix] = raw;
    state.time = 'between';
  }
  if (prefix === 'from') {
    state.from = [...new Set([...state.from, raw])];
    state.extended = true;
  }
  announce(`${prefix} became a filter: ${value}`);
}
export function consumeTokens(value, force = false) {
  let consumed = false;
  const query = value.replace(
    /(^|\s)(in|kind|is|changed|made|before|after|from):([\w.-]+)(\s|$)/gi,
    (all, lead, prefix, raw, end) => {
      if (!force && !end) return all;
      if (
        !prefixes[prefix.toLowerCase()]?.includes(raw.toLowerCase()) &&
        !['before', 'after'].includes(prefix)
      )
        return all;
      typedFilter(prefix.toLowerCase(), raw);
      consumed = true;
      return lead;
    },
  );
  state.query = consumed ? query.trim() : query;
  state.ring = 0;
  state.exactTypo = false;
  return consumed;
}
export function suggestions() {
  const match = state.query.match(/(?:^|\s)(in|kind|is|changed|made|before|after|from):([\w.-]*)$/i);
  const host = $('#search-suggestions');
  host.replaceChildren();
  host.hidden = !match;
  if (!match) return;
  const [whole, prefix, partial] = match;
  host.append(fragment('suggestions'));
  const popup = $('.pp10w', host);
  popup.removeAttribute('style');
  popup.style.width = '250px';
  const sample = $('.it', popup).cloneNode(true);
  popup.replaceChildren();
  prefixes[prefix]
    .filter((value) => value.startsWith(partial.toLowerCase()))
    .forEach((value) => {
      const node = sample.cloneNode(true);
      node.classList.remove('on', 'fo');
      const label = [...node.children].find((child) => child.tagName === 'SPAN' && !child.className);
      if (label) label.textContent = value;
      const counter = $('em', node);
      if (counter) counter.textContent = candidates().filter((row) => row.kind === value).length || '—';
      button(node, value);
      node.onclick = () => {
        state.query = state.query.slice(0, state.query.length - whole.length).trim();
        typedFilter(prefix, value);
        host.hidden = true;
        render();
        $('#search-query').focus();
        if (!reducedMotion())
          $$('.fc10w.on').forEach((chip) =>
            chip.animate(
              [
                { transform: 'translateY(-24px)', opacity: 0 },
                { transform: 'none', opacity: 1 },
              ],
              { duration: 180 },
            ),
          );
      };
      popup.append(node);
    });
  if (!popup.children.length) host.hidden = true;
  const field = $('.sfw10').getBoundingClientRect();
  host.style.left = `${Math.min(field.left + 120, innerWidth - 270)}px`;
  host.style.top = `${field.bottom + 6}px`;
}
export function syntaxHelp() {
  const host = $('#search-suggestions');
  host.replaceChildren(fragment('syntax'));
  host.hidden = false;
  const popup = $('.pp10w', host);
  popup.removeAttribute('style');
  popup.style.width = '480px';
  const field = $('.sfw10').getBoundingClientRect();
  host.style.left = `${Math.max(12, Math.min(field.left, innerWidth - 500))}px`;
  host.style.top = `${field.bottom + 54}px`;
  popup.tabIndex = -1;
  popup.setAttribute('role', 'dialog');
  popup.setAttribute('aria-label', 'What you can type');
  popup.focus();
}
export function suggestionKeys(event) {
  const host = $('#search-suggestions');
  if (host.hidden) return false;
  const items = $$('.it', host),
    index = items.indexOf(document.activeElement);
  if (event.key === 'Escape') {
    event.preventDefault();
    host.hidden = true;
    $('#search-query').focus();
    return true;
  }
  if ((event.key === 'Tab' && items.length) || (event.key === 'Enter' && index >= 0)) {
    event.preventDefault();
    (items[index] || items[0]).click();
    return true;
  }
  if (['ArrowDown', 'ArrowUp'].includes(event.key) && items.length) {
    event.preventDefault();
    items[(index + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length].focus();
    return true;
  }
  return false;
}
