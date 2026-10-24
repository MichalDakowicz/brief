const dialog = document.querySelector('dialog');
const input = document.querySelector('#query');
const results = document.querySelector('#results');
const launcher = document.querySelector('.launcher');
const count = document.querySelector('#result-count');
const state = { query: '', selected: 0, rows: [] };
try { document.body.dataset.motion = localStorage.getItem('brief.w001.motion') || 'system'; } catch { /* Follow system preference without storage. */ }

function item(title, meta, icon, group, extra = {}) { return { title, meta, icon, group, ...extra }; }
const commands = [
  item('$rebuild', 'npm run build', 'term', 'commands · brief'),
  item('$preview', 'next dev · :3000', 'term', 'commands · brief'),
  item('$deploy', 'firebase deploy', 'term', 'commands · brief'),
  item('$apk', 'gradle assembleRelease', 'term', 'commands · brief'),
  item('$test', 'vitest run', 'term', 'commands · brief'),
  item('$deploy', 'solar · vercel deploy', 'term', 'other projects')
];
const recent = [
  item('fix the redirect loop', 'brief · on it', 'k-glitch', 'recent'),
  item('rail icons at 20 px', 'chat · codex · 14m', 'chats', 'recent'),
  item('solar', 'project · 9 briefs', 'project', 'recent'),
  item('new brief', '', 'plus', 'do', { key: 'n' }),
  item('new chat', 'on michu-pc', 'chats', 'do'),
  item('split view', '', 'v-board', 'do', { key: 'ctrl \\' }),
  item('settings', '', 'aa', 'do')
];
const searchable = [
  item('solar', 'project · 9 briefs · apps', 'project', 'projects'),
  item('fix the redirect loop after google sign-in', 'brief · on it', 'k-glitch', 'briefs'),
  item('drop the old /auth/return route', 'brief · line: keep it as a redirect fallback', 'k-idea', 'briefs'),
  item('should a shared link redirect to the brief?', 'to brief · needs you', 'k-question', 'briefs'),
  item('console warnings on every start', 'brief · up next', 'k-glitch', 'briefs'),
  item('a solar panel readout on the dashboard', 'home server · up next', 'k-idea', 'briefs'),
  item('fix the redirect loop', 'claude · fix/redirect · 12m', 'chats', 'chats'),
  item('$deploy', 'brief web · line: redirect rules', 'term', 'commands')
];
function escapeHtml(value) {
  return value.replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
}
function highlight(value) {
  const query = state.query.replace(/^\$/, '').trim();
  if (!query) return escapeHtml(value);
  const index = value.toLowerCase().indexOf(query.toLowerCase());
  if (index < 0) return escapeHtml(value);
  return `${escapeHtml(value.slice(0, index))}<mark>${escapeHtml(value.slice(index, index + query.length))}</mark>${escapeHtml(value.slice(index + query.length))}`;
}
function icon(name) {
  if (name === 'project') return '<span class="project-icon" aria-hidden="true"></span>';
  return `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><use href="#i-${name}"></use></svg>`;
}
function getRows() {
  const query = state.query.toLowerCase().trim();
  if (!query) return recent;
  if (query.startsWith('$')) return commands.filter(row => `${row.title} ${row.meta}`.toLowerCase().includes(query.slice(1)));
  const matches = searchable.filter(row => `${row.title} ${row.meta}`.toLowerCase().includes(query));
  const project = matches.find(row => row.group === 'projects');
  if (project) matches.push(item(`new brief in ${project.title}`, '', 'plus', 'do'));
  if (matches.length) {
    // The source's redirect example includes two additional full-search line matches.
    if (!project) matches.push(item(`see all ${matches.length + (query.startsWith('redir') ? 2 : 0)} in search`, '', 'search', '', { action: 'search', key: '/' }));
    return matches;
  }
  return [
    item(`drop "${state.query}" as a new brief`, 'to brief', 'plus', 'nothing matches', { action: 'capture' }),
    item('search every line', 'under every brief', 'search', 'nothing matches', { action: 'search', key: '/' })
  ];
}
function render() {
  state.rows = getRows();
  state.selected = 0;
  const commandMode = state.query.trim().startsWith('$');
  let previousGroup;
  results.innerHTML = state.rows.map((row, index) => {
    let heading = '';
    if (row.group && row.group !== previousGroup) {
      const total = state.rows.filter(candidate => candidate.group === row.group).length;
      const showCount = ['briefs', 'projects', 'chats', 'commands'].includes(row.group);
      heading = `<div class="heading" role="presentation">${escapeHtml(row.group)}${showCount ? `<span class="count">${total}</span>` : ''}${row.group === 'commands · brief' ? '<span class="context">run on michu-pc</span>' : ''}</div>`;
    }
    previousGroup = row.group;
    return `${heading}<div class="option${row.action === 'search' ? ' more' : ''}" role="option" id="pick-${index}" aria-selected="${index === 0}" aria-label="${escapeHtml(row.title + (row.meta ? `, ${row.meta}` : ''))}" data-index="${index}">
      ${icon(row.icon)}<span class="copy">${highlight(row.title)}${row.meta ? `<span class="meta">${highlight(row.meta)}</span>` : ''}</span>
      <span class="right">${row.key ? `<kbd>${escapeHtml(row.key)}</kbd>` : ''}<kbd class="enter-key"${index ? ' hidden' : ''}>enter</kbd></span>
    </div>`;
  }).join('');
  if (state.rows[0]?.action === 'capture') results.insertAdjacentHTML('beforeend', '<div class="empty-hint">try a shorter word; the palette looks at titles, the full search reads every line</div>');
  if (!state.rows.length) results.innerHTML = '<div class="heading">nothing matches</div>';
  input.setAttribute('aria-activedescendant', state.rows.length ? 'pick-0' : '');
  document.querySelector('#enter-label').textContent = commandMode ? 'run' : 'open';
  document.querySelector('#beside-label').textContent = commandMode ? 'run and watch' : 'open beside';
  document.querySelector('.move').hidden = commandMode;
  count.textContent = `${state.rows.filter(row => !row.action).length} matches${state.rows[0]?.action === 'capture' ? ', nothing matches' : ''}`;
}
function select(index) {
  state.selected = index;
  results.querySelectorAll('[role="option"]').forEach((option, rowIndex) => {
    option.setAttribute('aria-selected', String(rowIndex === index));
    option.querySelector('.enter-key').hidden = rowIndex !== index;
  });
  input.setAttribute('aria-activedescendant', `pick-${index}`);
  results.querySelector(`#pick-${index}`)?.scrollIntoView({ block: 'nearest' });
}
function closePalette() {
  dialog.close();
  input.setAttribute('aria-expanded', 'false');
  launcher.focus();
}
function activate(beside = false, actionOverride) {
  const row = state.rows[state.selected];
  if (!row && !actionOverride) return;
  const detail = { action: actionOverride || row.action || (state.query.trim().startsWith('$') ? 'run' : 'open'), title: actionOverride ? undefined : row?.title, query: state.query, beside, pc: 'michu-pc' };
  dialog.dispatchEvent(new CustomEvent('prototype:navigate', { bubbles: true, detail }));
  document.querySelector('#outcome').textContent = JSON.stringify(detail);
  closePalette();
}
function openPalette() {
  if (dialog.open) return;
  state.query = '';
  input.value = '';
  render();
  dialog.showModal();
  input.setAttribute('aria-expanded', 'true');
  input.focus();
}
input.addEventListener('input', () => { state.query = input.value; render(); });
input.addEventListener('keydown', event => {
  if (event.isComposing) return;
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault();
    if (state.rows.length) select((state.selected + (event.key === 'ArrowDown' ? 1 : -1) + state.rows.length) % state.rows.length);
  }
  if (event.key === 'Enter') { event.preventDefault(); activate(event.ctrlKey || event.metaKey); }
});
results.addEventListener('pointermove', event => {
  const option = event.target.closest('[data-index]');
  if (option && Number(option.dataset.index) !== state.selected) select(Number(option.dataset.index));
});
results.addEventListener('mousedown', event => event.preventDefault());
results.addEventListener('click', event => {
  const option = event.target.closest('[data-index]');
  if (!option) return;
  select(Number(option.dataset.index));
  activate(event.ctrlKey || event.metaKey);
});
launcher.addEventListener('click', openPalette);
document.querySelector('.close').addEventListener('click', closePalette);
dialog.addEventListener('keydown', event => {
  if (event.key !== 'Tab') return;
  event.preventDefault();
  const next = document.activeElement === input ? document.querySelector('.close') : input;
  next.focus();
});
dialog.addEventListener('cancel', event => { event.preventDefault(); closePalette(); });
dialog.addEventListener('click', event => {
  const rect = dialog.getBoundingClientRect();
  if (event.target === dialog && (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom)) closePalette();
});
document.addEventListener('keydown', event => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    if (dialog.open) closePalette(); else openPalette();
  } else if (event.key === '/' && !event.target.closest('input, textarea, [contenteditable="true"]')) {
    event.preventDefault(); activate(false, 'search');
  }
});
openPalette();
