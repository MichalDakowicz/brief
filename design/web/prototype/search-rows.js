import { $, $$, text, state, button, sourceSet, fragment } from './search-model.js';

export function svg(name, size = 15, color = '#F1F2F3') {
  const node = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  for (const [key, value] of Object.entries({
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: color,
    'stroke-width': 1.9,
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
    'aria-hidden': true,
  }))
    node.setAttribute(key, value);
  const use = document.createElementNS(node.namespaceURI, 'use');
  use.setAttribute('href', `#i-${name}`);
  node.append(use);
  return node;
}
function highlight(root) {
  if (sourceSet() === 'fuzzy') return;
  const query = state.query === 'redirct' && !state.exactTypo ? 'redirect' : state.query;
  const words = (query.match(/"[^"]+"|-?\S+/g) || [])
    .filter((word) => !word.startsWith('-'))
    .map((word) => word.replaceAll('"', ''));
  const pattern = words.length
    ? new RegExp(words.map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'gi')
    : null;
  $$('.t, .ln10', root).forEach((node) => {
    const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT),
      leaves = [];
    while (walker.nextNode())
      if (!walker.currentNode.parentElement.closest('i')) leaves.push(walker.currentNode);
    $$('.m10', node).forEach((mark) => mark.replaceWith(...mark.childNodes));
    if (!pattern) return;
    // Recollect after removing source marks so every text node stays attached.
    const fresh = document.createTreeWalker(node, NodeFilter.SHOW_TEXT),
      texts = [];
    while (fresh.nextNode()) if (!fresh.currentNode.parentElement.closest('i')) texts.push(fresh.currentNode);
    texts.forEach((leaf) => {
      const parts = document.createDocumentFragment();
      let start = 0;
      for (const match of leaf.textContent.matchAll(pattern)) {
        parts.append(document.createTextNode(leaf.textContent.slice(start, match.index)));
        const mark = document.createElement('mark');
        mark.className = 'm10';
        mark.textContent = match[0];
        parts.append(mark);
        start = match.index + match[0].length;
      }
      parts.append(document.createTextNode(leaf.textContent.slice(start)));
      leaf.replaceWith(parts);
    });
  });
}
export function rowNode(record, index) {
  const template = document.createElement('template');
  template.innerHTML = record.html;
  const row = template.content.firstElementChild;
  row.classList.remove('frw3', 'hvw3', 'sel');
  row.classList.add('hit');
  row.id = `search-result-${index}`;
  row.dataset.id = record.id;
  row.dataset.index = index;
  row.tabIndex = -1;
  row.setAttribute('role', 'option');
  row.setAttribute(
    'aria-label',
    `${record.project}, ${record.title}, ${record.status}, ${text($('.ln10', row))}`,
  );
  row.setAttribute('aria-selected', state.selected.has(record.id));
  row.classList.toggle('sel', state.selected.has(record.id));
  row.classList.toggle('frw3', index === state.ring);
  const glyph = $('.g', row);
  const originalGlyph = $('svg', glyph)?.cloneNode(true);
  glyph.replaceChildren(originalGlyph || svg('k-' + record.kind, 18, '#9B9FA6'));
  const pick = document.createElement('span');
  pick.className = 'cbw2 search-pick';
  pick.dataset.action = 'pick';
  button(pick, `Pick ${record.title}`);
  if (state.selected.has(record.id)) pick.append(svg('check', 11, '#0E0F11'));
  glyph.append(pick);
  const tools = $('.qa3', fragment('redirect')).cloneNode(true);
  [...tools.children].forEach((tool, index) => {
    tool.dataset.action = ['send', 'beside', 'more'][index];
    button(tool, tool.getAttribute('aria-label'));
  });
  $('.rt', row).replaceChildren(tools);
  const lines = $$('.ln10', row),
    expand = $('.ml10w', row);
  if (expand) {
    const expanded = state.expanded.has(record.id);
    lines.slice(1).forEach((line) => {
      line.hidden = !expanded;
    });
    expand.dataset.action = 'lines';
    button(expand, expanded ? 'Fold matching lines' : 'Expand matching lines');
    if (lines.length > 1) {
      expand.replaceChildren(svg(expanded ? 'chevd' : 'chev', 11));
      expand.append(
        document.createTextNode(
          expanded ? `all ${lines.length} lines · ←` : `${lines.length - 1} more lines match · →`,
        ),
      );
    }
  }
  const edited = state.edits.get(record.id);
  if (edited?.status) {
    $('.m', row).textContent = edited.status;
    row.classList.toggle('set', ['done', 'archive', 'parked'].includes(edited.status));
  }
  row.setAttribute(
    'aria-label',
    `${record.project}, ${record.title}, ${edited?.status || record.status}, ${text($('.ln10', row))}`,
  );
  if (record.sourceLines && !$('.ln10', row)) {
    const words = state.query
      .toLowerCase()
      .replaceAll('"', '')
      .split(/\s+/)
      .filter((word) => word && !word.startsWith('-'));
    const match = record.sourceLines.find(
      (line) => words.length && words.every((word) => line.toLowerCase().includes(word)),
    );
    if (match && !words.every((word) => record.title.toLowerCase().includes(word))) {
      const line = document.createElement('span');
      line.className = 'ln10';
      const label = document.createElement('i');
      label.textContent = 'line · ';
      line.append(label, document.createTextNode(match));
      $('.tx', row).append(line);
    }
  }
  highlight(row);
  return row;
}
