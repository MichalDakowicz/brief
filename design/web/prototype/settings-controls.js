import { $, $$, text, state, open, announce, boundary } from './settings-app.js';

const storageKey = 'brief-prototype-settings-v1';
let saved;
try {
  saved = JSON.parse(localStorage.getItem(storageKey) || '{}');
} catch {
  saved = {};
}
export function remember(page) {
  const root = $('#settings-content');
  saved[page] = {
    groups: $$('.sg9, .chips', root).map((group) =>
      [...group.children].map((node) => node.classList.contains('on')),
    ),
    switches: $$('.sw9', root).map((node) => node.classList.contains('on')),
    edits: $$('[data-edit]', root)
      .filter((node) => !node.dataset.edit.includes('password'))
      .map((node) => ({ key: node.dataset.edit, value: node.isContentEditable ? text(node) : node.value })),
  };
  const choices = $$('.sg9', root).map((group) => text($('.on', group)));
  saved[page].summary =
    page === 'questions'
      ? choices[0]
      : page === 'replies'
        ? `${choices[0]} · ${choices[1]}`
        : page === 'language'
          ? choices[0]
          : page === 'finishing'
            ? choices[1]?.split(',')[0]
            : page === 'agents'
              ? `${text($('.chips .on', root)).slice(1)} · ${choices[0]}`
              : page === 'keyboard'
                ? $('.sw9', root)?.classList.contains('on')
                  ? 'bare keys'
                  : 'alt + keys'
                : null;
  localStorage.setItem(storageKey, JSON.stringify(saved));
  summaries();
}
export function summaries() {
  Object.entries(saved).forEach(([page, data]) => {
    const label = $(`.sl9w [data-page="${page}"] em`);
    if (label && data.summary) label.textContent = data.summary;
  });
}
export function restore(page) {
  const data = saved[page];
  if (!data) return;
  $$('#settings-content .sg9, #settings-content .chips').forEach((group, i) => {
    [...group.children].forEach((node, j) => {
      if (data.groups[i]?.[j] !== undefined) node.classList.toggle('on', data.groups[i][j]);
      node.setAttribute('aria-checked', node.classList.contains('on'));
    });
  });
  $$('#settings-content .sw9').forEach((node, i) => {
    if (data.switches[i] !== undefined) node.classList.toggle('on', data.switches[i]);
    node.setAttribute('aria-checked', node.classList.contains('on'));
  });
  if (page === 'branches') {
    const style = $$('.lc9').find((node) => text($(':scope > b', node)) === 'style');
    commitPreview(text($('.sg9 .on', style)));
  }
}
function commitPreview(value) {
  const copy =
    value === 'plain'
      ? ['Run the session check once on the callback', 'Cover the callback redirect with a test']
      : value === 'your own'
        ? [
            '[glitch] auth: run the session check once on the callback',
            '[glitch] auth: cover the callback redirect',
          ]
        : [
            'fix(auth): run the session check once on the callback',
            'test(auth): cover the callback redirect',
          ];
  $$('.cm9w .h').forEach((title, i) => {
    title.textContent = copy[i];
  });
}
export function editValue(key) {
  return saved[state.page]?.edits.find((edit) => edit.key === key)?.value;
}
export function savedVariant(page) {
  const data = saved[page];
  if (page === 'questions') {
    const index = data?.groups[0]?.findIndex(Boolean);
    return index === 0 ? 'questions-simple' : index === 2 ? 'questions-open' : page;
  }
  if (page === 'replies' && data?.groups[1]?.[2]) return 'replies-full';
  return page;
}
export function button(node, action, label = text(node)) {
  node.tabIndex = 0;
  node.setAttribute('role', 'button');
  if (label) node.setAttribute('aria-label', label);
  node.addEventListener('click', action);
  node.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      node.click();
    }
  });
}
function groupLabel(group) {
  return (
    text(group.closest('.lc9')?.querySelector(':scope > b')) ||
    text(group.closest('.g9')?.querySelector('.gh9'))
  );
}
async function pick(node, group) {
  const value = text(node),
    label = groupLabel(group);
  [...group.children].forEach((child) => {
    child.classList.toggle('on', child === node);
    child.setAttribute('aria-checked', child === node);
  });
  announce(`${label}: ${value}`);
  if (!group.closest('#settings-content')) return;
  if (group.closest('#settings-content')) remember(state.page);
  if (state.page === 'questions' && label === 'question level') {
    await open('questions', value === 'balanced' ? 'questions' : `questions-${value}`, { save: false });
    // The chosen fixture supplies its own preview and selection.
    const level = $('.sg9');
    [...level.children].forEach((child) => child.classList.toggle('on', text(child) === value));
    remember('questions');
  }
  if (state.page === 'replies' && label === 'how long') {
    if (value === 'full') await open('replies', 'replies-full', { save: false });
    else if (state.variant === 'replies-full') await open('replies', 'replies', { save: false });
    if (value === 'one line') $('.db9')?.querySelector('.ls')?.remove();
    const previews = $$('.pv9w .pl em');
    if (previews[1]) previews[1].textContent = value;
    if (value === 'one line') {
      const body = $$('.pv9w .db9')[1];
      if (body) {
        const summary = body.querySelector(':scope > span:nth-child(2)');
        if (summary) summary.textContent = 'fixed the redirect loop.';
        $('.ls', body)?.remove();
      }
    }
  }
  if (state.page === 'branches' && label === 'style') {
    commitPreview(value);
    $('.custom-commit')?.remove();
    if (value === 'your own') {
      const input = document.createElement('input');
      input.className = 'provider-url custom-commit';
      input.value = '[{kind}] {scope}: {what}';
      input.setAttribute('aria-label', 'Your commit style');
      group.after(input);
      input.addEventListener('input', () =>
        $$('.cm9w .h').forEach((title, i) => {
          title.textContent = input.value
            .replaceAll('{kind}', 'glitch')
            .replaceAll('{scope}', 'auth')
            .replaceAll(
              '{what}',
              i ? 'cover the callback redirect' : 'run the session check once on the callback',
            );
        }),
      );
    }
  }
  if (state.page === 'finishing' && ["when it's done", 'when it fails'].includes(label)) {
    const result = $$('.fl9x .fs9').at(-1);
    if (result) result.textContent = value.startsWith('back') ? 'back' : value;
  }
  if (state.page === 'display' && label === 'motion') {
    const motion = value === 'as the system' ? 'system' : value;
    document.documentElement.dataset.motion = motion;
    localStorage.setItem('brief.w001.motion', motion);
  }
  if (state.page === 'keyboard' && label === 'key hints on buttons')
    document.documentElement.dataset.hints = value;
  if (label === 'provider' && value === 'your own url' && !$('.provider-url')) {
    const input = document.createElement('input');
    input.className = 'provider-url';
    input.placeholder = 'http://michu-nas.local:11434/v1';
    input.setAttribute('aria-label', 'Provider URL');
    group.after(input);
    input.focus();
  }
  if (value === 'mac + linux' || value === 'windows') {
    if (value === 'mac + linux') boundary('mac + linux setup · paired-PC fixture');
  }
}
export function enhance(root) {
  $$('.sw9', root).forEach((node) => {
    const row = node.closest('.r9');
    const label = text($('.rt9 b', row));
    node.setAttribute('role', 'switch');
    node.setAttribute('aria-checked', node.classList.contains('on'));
    if (node.classList.contains('no') || row?.classList.contains('dis'))
      node.setAttribute('aria-disabled', 'true');
    button(
      node,
      () => {
        if (node.classList.contains('no') || row?.classList.contains('dis')) return;
        node.classList.toggle('on');
        node.setAttribute('aria-checked', node.classList.contains('on'));
        if (label === 'bare keys')
          document.documentElement.dataset.bare = node.classList.contains('on') ? 'on' : 'off';
        if (state.page === 'branches' && label.includes('co-authored'))
          $$('.cm9w .t').at(-1).hidden = !node.classList.contains('on');
        if (state.page === 'branches' && label.includes('a Brief:'))
          $$('.cm9w .t')[0].hidden = !node.classList.contains('on');
        announce(`${label}: ${node.classList.contains('on') ? 'on' : 'off'}`);
        if (root.closest('#settings-content') || root.id === 'settings-content') remember(state.page);
      },
      label,
    );
    node.setAttribute('role', 'switch');
  });
  $$('.sg9, .chips', root).forEach((group) => {
    const multi = state.page === 'digest' && group.classList.contains('chips');
    group.setAttribute('role', multi ? 'group' : 'radiogroup');
    group.setAttribute('aria-label', groupLabel(group) || 'choices');
    [...group.children].forEach((node) => {
      if (!node.matches('span')) return;
      button(node, () => {
        if (multi) {
          node.classList.toggle('on');
          node.setAttribute('aria-checked', node.classList.contains('on'));
          remember(state.page);
        } else pick(node, group);
      });
      node.setAttribute('role', multi ? 'checkbox' : 'radio');
      node.setAttribute('aria-checked', node.classList.contains('on'));
    });
    group.addEventListener('keydown', (event) => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      const items = [...group.children],
        current = items.indexOf(document.activeElement);
      const index =
        event.key === 'Home'
          ? 0
          : event.key === 'End'
            ? items.length - 1
            : (current + (event.key === 'ArrowRight' ? 1 : -1) + items.length) % items.length;
      items[index].focus();
      items[index].click();
    });
  });
  $$('.phd9', root).forEach((node) => {
    node.tabIndex = -1;
  });
}
