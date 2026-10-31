import {
  state,
  icon,
  update,
  subscribe,
  announce,
  boundary,
  toast,
  undo,
  fullMotion,
  stateIcon,
  importanceIcon,
} from './brief-state.js';
import { initBriefMenus } from './brief-menus.js';
import { initBriefPictures } from './brief-pictures.js';
const symbols = document.createElement('div');
symbols.hidden = true;
symbols.innerHTML = await (await fetch('brief-icons.svg')).text();
document.body.append(symbols);
const cropTemplate = document.createElement('template');
cropTemplate.innerHTML = await (await fetch('picture-crop.html')).text();
document.body.append(cropTemplate.content);
try {
  document.body.dataset.motion = localStorage.getItem('brief.w001.motion') || 'system';
} catch {
  /* System motion. */
}
const title = document.querySelector('#brief-thought'),
  field = document.querySelector('#brief-edit');
function edit() {
  menus.close();
  field.value = state.title;
  title.hidden = true;
  field.hidden = false;
  document.querySelector('#edit-hint').hidden = false;
  field.style.height = title.style.height || 'auto';
  field.style.height = field.scrollHeight + 'px';
  field.focus();
  field.select();
}
function finishEdit(save) {
  const next = field.value.trim();
  if (save && next && next !== state.title) update({ title: next, history: [...state.history, state.title] });
  field.hidden = true;
  title.hidden = false;
  document.querySelector('#edit-hint').hidden = true;
  title.focus();
  announce(save ? 'wording saved' : 'kept the old words');
}
async function copy(link = false) {
  try {
    await navigator.clipboard.writeText(
      link
        ? new URL('W501-brief-top.html', location.href).href
        : state.title +
            '\n\nbrief · ' +
            state.kind +
            '\n' +
            [...document.querySelectorAll('.ln2>span:first-child')]
              .map((node) => node.textContent)
              .join('\n'),
    );
    toast(link ? 'link copied' : 'prompt copied');
  } catch {
    announce('clipboard unavailable');
  }
}
function drop() {
  const dialog = document.querySelector('#brief-confirm');
  dialog.querySelector('p').textContent = state.title;
  dialog.showModal();
  document.querySelector('#brief-keep').focus();
}
const menus = initBriefMenus({ edit, copy: () => copy(), link: () => copy(true), drop });
const pictures = initBriefPictures();
function render() {
  title.textContent = state.title;
  document.querySelector('#brief-compact-title').textContent = state.title;
  document.querySelector('#brief-kind').innerHTML = icon('k-' + state.kind, 15) + state.kind;
  document.querySelector('#brief-property-state').innerHTML =
    icon(stateIcon(state.status), 15) + state.status + icon('chevd', 13);
  document.querySelector('#brief-property-kind').innerHTML =
    icon('k-' + state.kind, 15) + state.kind + icon('chevd', 13);
  document.querySelector('#brief-property-importance').innerHTML =
    importanceIcon(state.importance, 15) + state.importance + icon('chevd', 13);
  document.querySelector('#brief-history-count').textContent = `${8 + state.history.length} · last 11:20`;
  const area = document.querySelector('#brief-actions'),
    previous = area.dataset.status;
  area.dataset.status = state.status;
  if (state.status === 'up next' || state.status === 'parked')
    area.innerHTML = `<button class="send" data-send>${icon('desk', 20)}send to agent</button><button class="ab" data-copy aria-label="Copy a prompt" title="copy a prompt · c">${icon('copyi', 20)}</button><button class="ab" data-edit aria-label="Edit the wording" title="edit the wording · e">${icon('pen', 20)}</button><button class="ab" data-picture aria-label="Add a picture" title="picture · p">${icon('image', 20)}</button>`;
  else {
    const label =
      state.status === 'on it · you'
        ? "<b>you</b>'re on it · since 10:02 · no agent"
        : state.status === 'on it'
          ? `<b>${state.agent || 'claude'}</b> · editing src/routes/auth.ts`
          : state.status === 'needs you'
            ? 'claude asks · 1 question'
            : state.status === 'back'
              ? 'a debrief back · claude · 5m'
              : 'done · 1d · claude';
    const controls =
      state.status === 'on it · you'
        ? `<button data-send>${icon('desk', 15)}send to agent</button><button class="lime-button" data-done>${icon('check', 15)}done</button>`
        : state.status === 'on it'
          ? `<button data-chat-beside aria-label="Open chat beside" title="the chat, beside · ctrl enter">${icon('v-board', 16)}</button><button data-chat>${icon('chats', 15)}chat</button>`
          : state.status === 'needs you'
            ? '<button class="amber-button" data-answer>answer<kbd>a</kbd></button>'
            : state.status === 'back'
              ? `<button data-read>read</button><button class="lime-button" data-done>${icon('check', 15)}done</button>`
              : '<button data-reopen>reopen</button>';
    area.innerHTML = `<div class="strip ${state.status === 'needs you' ? 'amb' : state.status === 'back' ? 'lime' : ''}"><span class="strip-symbol ${state.status.startsWith('on it') ? 'working' : ''}">${icon(stateIcon(state.status), 15)}</span><span class="sx">${label}</span>${controls}</div>`;
  }
  if (previous && previous !== state.status && fullMotion()) {
    area.classList.remove('strip-enter');
    requestAnimationFrame(() => area.classList.add('strip-enter'));
  }
}
document
  .querySelectorAll('[data-icon]')
  .forEach((node) => (node.innerHTML = icon(node.dataset.icon, Number(node.dataset.size) || 20)));
subscribe(render);
update();
document
  .querySelectorAll('[data-property]')
  .forEach((button) => (button.onclick = () => menus.properties(button)));
title.onclick = edit;
field.oninput = () => {
  field.style.height = 'auto';
  field.style.height = field.scrollHeight + 'px';
};
field.onkeydown = (event) => {
  if (event.key === 'Escape') {
    event.preventDefault();
    finishEdit(false);
  }
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault();
    finishEdit(true);
  }
};
document.querySelector('#brief-more').onclick = (event) => menus.more(event.currentTarget);
document.querySelector('#brief-actions').onclick = (event) => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.hasAttribute('data-send')) menus.send(button);
  else if (button.hasAttribute('data-edit')) edit();
  else if (button.hasAttribute('data-copy')) void copy();
  else if (button.hasAttribute('data-picture')) pictures.pick();
  else if (button.hasAttribute('data-done')) update({ status: 'done', agent: null });
  else if (button.hasAttribute('data-reopen')) update({ status: 'up next', agent: null });
  else
    boundary(
      button.hasAttribute('data-answer')
        ? 'answer brief · W403'
        : button.hasAttribute('data-read')
          ? 'read debrief · W502'
          : 'open chat',
      { beside: button.hasAttribute('data-chat-beside') },
    );
};
document
  .querySelectorAll('[data-boundary]')
  .forEach((button) => (button.onclick = () => boundary(button.dataset.boundary)));
document.querySelector('#brief-undo').onclick = undo;
document.querySelector('#brief-keep').onclick = () => document.querySelector('#brief-confirm').close();
document.querySelector('#brief-drop').onclick = () => {
  document.querySelector('#brief-confirm').close();
  boundary('drop brief');
  toast('brief dropped', () => announce('brief restored'));
};
document.querySelector('#brief-confirm').onkeydown = (event) => {
  if (event.key === 'Enter') {
    event.preventDefault();
    document.querySelector('#brief-drop').click();
  }
};
document.querySelector('#brief-sim-state').onchange = (event) =>
  update({ status: event.target.value, agent: event.target.value === 'on it' ? 'claude' : null });
document.querySelector('.brief-workspace').onscroll = (event) =>
  document
    .querySelector('#brief-head')
    .classList.toggle(
      'compact',
      title.getBoundingClientRect().bottom <= event.target.getBoundingClientRect().top + 40,
    );
document.addEventListener('keydown', (event) => {
  if (
    event.target.closest('input,textarea,select,[contenteditable]') ||
    document.querySelector('dialog[open]') ||
    !document.querySelector('#brief-popover').hidden
  )
    return;
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') {
    if (undo()) event.preventDefault();
    return;
  }
  if ((event.ctrlKey || event.metaKey) && event.key === 'Enter' && state.agent) {
    event.preventDefault();
    boundary('open chat beside');
    return;
  }
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  const key = event.key.toLowerCase();
  const actions = {
    e: edit,
    s: () => menus.properties(document.querySelector('#brief-property-state')),
    r: () =>
      menus.send(document.querySelector('[data-send]') || document.querySelector('#brief-property-state')),
    c: () => copy(),
    p: pictures.pick,
    m: () => menus.more(document.querySelector('#brief-more')),
    delete: drop,
    a: () => state.status === 'needs you' && boundary('answer brief · W403'),
  };
  if (actions[key]) {
    event.preventDefault();
    actions[key]();
  }
});

if (document.body.hasAttribute('data-thread')) await (await import('./thread-app.js')).initBriefThread();
