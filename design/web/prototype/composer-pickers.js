import { html, icon, boundary, fullMotion } from './chat-state.js';
const briefs = [
  ['fix the redirect loop', 'on it', 'k-glitch'],
  ['rail icons at 20 px', 'on it', 'file'],
  ['share sheet loses the kind', 'back', 'file'],
  ['which auth provider?', 'needs you', 'file'],
  ['swipe between projects', 'up next', 'file'],
];
const otherBriefs = [['a solar panel readout on the dashboard', 'home server · up next', 'file']];
const files = [
  ['src/lib/session.ts', '142'],
  ['src/lib/sessionStore.ts', '48'],
  ['src/hooks/useSession.ts', '61'],
  ['tests/session.test.ts', '90'],
];
const preview = `10  import { supabase } from "./supabase"
11
12  export async function refreshSession() {
13    const s = await supabase.auth.getSession()
14    if (!s.data.session) return null
15    return s.data.session
16  }
17
18  export function isCallback(path: string) {
19    return path.startsWith("/auth/callback")
20  }`;
export function initComposerPickers(api) {
  const { field } = api,
    pop = document.querySelector('#composer-popover');
  let match = null,
    rows = [],
    selected = 0,
    other = false,
    dismissed = '',
    signature = '';
  function close() {
    dismissed = signature;
    match = null;
    pop.hidden = true;
    pop.className = '';
    field.removeAttribute('aria-activedescendant');
    field.setAttribute('aria-expanded', 'false');
  }
  field.setAttribute('aria-haspopup', 'listbox');
  function inspect() {
    if (document.activeElement !== field || api.listening) return;
    const before = field.value.slice(0, field.selectionStart);
    const found = before.match(/(?:^|\s)([$@/])([^\s$@/]*)$/);
    if (!found) {
      if (match) close();
      dismissed = '';
      return;
    }
    const next = found[1] + found[2];
    if (next === dismissed) return;
    if (next !== signature) selected = 0;
    signature = next;
    match = {
      kind: found[1],
      query: found[2],
      start: field.selectionStart - next.length,
      end: field.selectionStart,
    };
    rows = (
      match.kind === '$'
        ? other
          ? otherBriefs
          : briefs
        : match.kind === '@'
          ? files
          : [['test', 'runs npm test as a job', 'term']]
    ).filter((row) => row[0].toLowerCase().includes(match.query.toLowerCase()));
    selected = Math.min(selected, Math.max(0, rows.length - 1));
    render();
  }
  function render() {
    const opening = pop.hidden;
    pop.hidden = false;
    pop.style.left = '0px';
    pop.style.bottom = `${document.querySelector('#chat-dock-wrap').offsetHeight - api.composer.offsetTop + 12}px`;
    pop.className = 'composer-picker' + (match.kind === '@' ? ' file-picker' : '');
    field.setAttribute('aria-expanded', 'true');
    field.setAttribute('aria-controls', 'composer-picker-list');
    field.setAttribute('aria-activedescendant', `composer-option-${selected}`);
    const title =
      match.kind === '$'
        ? `$ brief · ${other ? 'other projects' : 'its briefs tab'} · <button id="composer-other">${other ? 'brief' : 'other projects'}</button>`
        : match.kind === '@'
          ? '@ files · MichalDakowicz/brief'
          : '/ skills and commands';
    pop.innerHTML = `<div class="picker-list"><header>${title}</header><div id="composer-picker-list" role="listbox" aria-label="${match.kind === '$' ? 'Briefs' : match.kind === '@' ? 'Files' : 'Skills and commands'}">${rows.length ? rows.map((row, i) => `<button role="option" id="composer-option-${i}" aria-selected="${i === selected}" data-token-row="${i}">${icon(row[2] || 'file', 14)}<span>${html(row[0])}</span><em class="${row[1] === 'needs you' ? 'amber' : row[1] === 'on it' ? 'lime' : ''}">${html(row[1])}</em></button>`).join('') : '<p class="picker-empty">no matches</p>'}</div></div>${match.kind === '@' ? `<section class="file-preview"><header>${html(rows[selected]?.[0] || '')} · ${rows[selected]?.[1] || 0} lines</header>${selected === 0 ? `<pre>${html(preview)}</pre>` : '<div class="preview-empty">preview on michu-pc<button id="composer-open-file">open beside</button></div>'}</section>` : ''}<footer>↑ ↓ move${match.kind === '@' ? ', the preview follows' : ''} · enter puts it in · ${match.kind === '@' ? 'ctrl enter opens it beside' : match.kind === '$' ? 'tab other projects' : 'tokens insert text'} · esc closes</footer>`;
    pop.querySelectorAll('[data-token-row]').forEach((button) => {
      button.onpointerdown = (event) => event.preventDefault();
      button.onclick = () => choose(+button.dataset.tokenRow);
      button.onpointerenter = () => {
        selected = +button.dataset.tokenRow;
        setSelected();
      };
    });
    const otherButton = pop.querySelector('#composer-other');
    if (otherButton) {
      otherButton.onpointerdown = (e) => e.preventDefault();
      otherButton.onclick = () => {
        other = !other;
        inspect();
      };
    }
    pop.querySelector('#composer-open-file')?.addEventListener('click', () => openFile());
    if (opening && fullMotion())
      pop.animate(
        [
          { opacity: 0, transform: 'translateY(8px)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 160, easing: 'ease-out' },
      );
  }
  function setSelected() {
    field.setAttribute('aria-activedescendant', `composer-option-${selected}`);
    pop
      .querySelectorAll('[data-token-row]')
      .forEach((b) => b.setAttribute('aria-selected', +b.dataset.tokenRow === selected));
    if (match.kind === '@') render();
  }
  function choose(index) {
    const row = rows[index];
    if (!row) return;
    const token = match.kind + row[0] + ' ';
    field.setRangeText(token, match.start, match.end, 'end');
    close();
    field.focus();
    api.sync();
  }
  function openFile() {
    if (rows[selected]) boundary('open file beside · W003', { path: rows[selected][0] });
    close();
    field.focus();
  }
  function key(event) {
    if (!match || pop.hidden || !pop.classList.contains('composer-picker')) return false;
    if (!['ArrowUp', 'ArrowDown', 'Enter', 'Escape', 'Tab'].includes(event.key)) return false;
    if (event.key === 'Tab' && match.kind !== '$') {
      close();
      return false;
    }
    event.preventDefault();
    event.stopPropagation();
    if (event.key === 'Escape') close();
    else if (event.key === 'Tab') {
      other = !other;
      inspect();
    } else if (event.key === 'Enter') {
      if (event.ctrlKey && match.kind === '@') openFile();
      else choose(selected);
    } else if (rows.length) {
      selected = (selected + (event.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length;
      setSelected();
    }
    return true;
  }
  document.addEventListener('pointerdown', (event) => {
    if (!pop.contains(event.target) && event.target !== field) close();
  });
  field.addEventListener('blur', () => {
    if (pop.classList.contains('composer-picker')) close();
  });
  return { inspect, close, key };
}
