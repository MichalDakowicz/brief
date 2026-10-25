import { $, $$, state, fragment, button, kind, quote, save } from './extension-model.js';
export function render() {
  const host = $('#extension-popup');
  host.hidden = !state.open;
  if (!state.open) return;
  host.replaceChildren(
    fragment(
      state.dropped
        ? 'dropped'
        : !state.signed
          ? 'signed-out'
          : state.type === 'selection'
            ? 'selection'
            : 'page',
    ),
  );
  const popup = $('.xpw11', host);
  popup.setAttribute('role', 'dialog');
  popup.setAttribute('aria-label', 'Send to Brief');
  if (state.dropped) return renderDropped(popup);
  const wf = $('.wf', popup);
  wf.replaceChildren();
  const editor = document.createElement('textarea');
  editor.id = 'extension-editor';
  editor.rows = 1;
  editor.placeholder = 'say why, or leave it';
  editor.setAttribute('aria-label', 'Why send this to Brief');
  editor.value = state.text;
  wf.append(editor);
  if (state.type === 'selection') {
    const selection = document.createElement('span');
    selection.className = 'q';
    selection.textContent = quote;
    wf.append(selection);
  }
  if (state.type === 'picture') {
    const art = $('.im11', $('#extension-article')).cloneNode(true);
    art.setAttribute('role', 'img');
    art.setAttribute('aria-label', 'Selected callback figure');
    wf.after(art);
  }
  const label = $('.xh11 > span:not(.bm):not(.r)', popup);
  if (label)
    label.textContent =
      state.type === 'selection' ? '· a selection' : state.type === 'picture' ? '· a picture' : '· this page';
  if (!state.link) $('.lk11w', popup).remove();
  else button($('.lk11w .x', popup), 'Remove page link');
  editor.oninput = () => {
    state.text = editor.value;
    resize();
    save();
    updateChoices();
  };
  if (state.signed) {
    const groups = $$('.fi', popup);
    groups.forEach((group, groupIndex) => {
      $('.chips', group).setAttribute('role', 'radiogroup');
      $('.chips', group).setAttribute('aria-label', groupIndex ? 'Kind it' : 'File it');
      $$('.chp', group).forEach((chip) => {
        const name = chip.textContent.replace('guessed', '').trim();
        chip.dataset.group = groupIndex ? 'kind' : 'project';
        chip.dataset.value = name;
        button(chip, name, 'radio');
      });
    });
    button($('.sh', popup), 'Change shelf');
    button($('.go', popup), 'Drop');
    updateChoices();
  } else button($('.bt10w', popup), 'Sign in at brief.app');
  resize();
  editor.focus();
}
export function resize() {
  const editor = $('#extension-editor');
  if (!editor) return;
  editor.style.height = '22px';
  editor.style.height = `${Math.max(22, editor.scrollHeight)}px`;
}
export function updateChoices() {
  const popup = $('.xpw11');
  if (!popup || !state.signed || state.dropped) return;
  $$('.chp', popup).forEach((chip) => {
    const selected =
      chip.dataset.group === 'kind'
        ? chip.dataset.value === kind()
        : chip.dataset.value === (state.project || 'to brief');
    chip.classList.toggle('on', selected && (chip.dataset.group === 'kind' || Boolean(state.project)));
    chip.setAttribute('aria-checked', String(selected));
    chip.tabIndex = selected ? 0 : -1;
    $('.gs', chip)?.remove();
    if (chip.dataset.group === 'kind') {
      $('svg', chip).setAttribute('stroke', selected ? '#F1F2F3' : '#9B9FA6');
      if (selected && !state.kind) {
        const guessed = document.createElement('span');
        guessed.className = 'gs';
        guessed.textContent = 'guessed';
        chip.append(guessed);
      }
    }
  });
  const go = $('.go', popup),
    icon = $('svg', go).cloneNode(true),
    key = $('.kbs', go).cloneNode(true);
  go.replaceChildren(
    icon,
    document.createTextNode(state.project ? `drop into ${state.project}` : 'drop'),
    key,
  );
  go.setAttribute('aria-label', state.project ? `Drop into ${state.project}` : 'Drop');
}
function renderDropped(popup) {
  const { record } = state.dropped;
  popup.classList.add('swapping');
  $('.dn b', popup).textContent =
    record.status === 'waiting'
      ? 'waiting for connection'
      : record.project
        ? `dropped into ${record.project}`
        : 'dropped into brief';
  $('.dn > span', popup).textContent = `${record.kind}${record.links.length ? ' · with the link' : ''}`;
  button($('.bt10w:not(.gh)', popup), 'Open it');
  button($('.bt10w.gh', popup), 'Undo drop');
}
