import { rows, state, find, change, listen, emit, html, icon, announce, boundary } from './chats-state.js';
import { initChatsList } from './chats-list.js';
import { initNewChat } from './new-chat.js';
import { initChatsDialogs } from './chats-dialogs.js';
import { initChatsRace } from './chats-race.js';
const symbols = document.createElement('div');
symbols.hidden = true;
symbols.innerHTML = await (await fetch('chats-icons.svg')).text();
document.body.append(symbols);
document
  .querySelectorAll('[data-icon]')
  .forEach((node) => (node.innerHTML = icon(node.dataset.icon, Number(node.dataset.size) || 18)));
try {
  document.body.dataset.motion = localStorage.getItem('brief.w001.motion') || 'system';
} catch {}
initChatsList();
initChatsDialogs();
initNewChat();
initChatsRace();
const frame = document.querySelector('#chat-frame'),
  saved = document.querySelector('#saved-panel');
function openChat({ id, beside = false, newTab = false }) {
  const row = find(id) || {
    id,
    title: 'oauth callback 500',
    project: 'brief',
    agent: 'claude',
    group: 'lately',
    meta: 'saved chat',
  };
  if (beside) {
    boundary('open chat beside · W003', { id });
    return;
  }
  if (newTab) {
    window.open(`W701-chats.html?chat=${encodeURIComponent(id)}`, '_blank', 'noopener');
    return;
  }
  state.newChat = false;
  change({ selected: id });
  row.unread = false;
  document.querySelector('#new-panel').hidden = true;
  document.querySelector('#race-panel').hidden = true;
  document.querySelector('#brief-context-panel').hidden = true;
  document.querySelector('.tab-label').textContent = row.title;
  if (id === 'redirect') {
    saved.hidden = true;
    frame.hidden = false;
    frame.src = 'W601-chat-thread.html?embedded=1' + (row.group === 'needs you' ? '&waiting=approval' : '');
  } else {
    frame.hidden = true;
    saved.hidden = false;
    saved.innerHTML = `<header><h1>${html(row.title)}</h1><p>${html(row.project + ' · ' + row.agent + ' · michu-pc')}</p></header><p class="saved-status">${html(row.meta)}</p>${row.group === 'needs you' ? `<button id="saved-answer" class="answer-action">answer ${icon('reply', 14)}</button>` : ''}`;
    saved.querySelector('button')?.addEventListener('click', () => emit('answer', { id, popup: true }));
  }
}
document.addEventListener('chats:open', (e) => openChat(e.detail));
document.addEventListener('chats:boundary', (e) => boundary(e.detail.action));
document
  .querySelectorAll('[data-chats-boundary]')
  .forEach((b) => (b.onclick = () => boundary(b.dataset.chatsBoundary)));
document.querySelector('[aria-label="New chat"]').onclick = () => emit('new');
document.querySelector('#chats-simulation').onchange = (e) => {
  const mode = e.target.value;
  if (mode === 'offline') {
    change({ offline: true });
  } else if (mode === 'online') {
    change({ offline: false });
  } else if (mode === 'trusted') {
    emit('trusted');
  } else if (mode === 'debrief') {
    const row = find('rail');
    row.group = 'lately';
    row.meta = 'debrief back · brief · now';
    row.unread = true;
    rows.splice(rows.indexOf(row), 1);
    rows.splice(0, 0, row);
    change();
    const toast = document.querySelector('#chats-toast');
    toast.hidden = false;
    toast.innerHTML = `debrief back · rail icons at 20 px <button>open <kbd>enter</kbd></button>`;
    toast.querySelector('button').onclick = () => {
      openChat({ id: 'rail' });
      toast.hidden = true;
    };
  } else if (mode === 'from-brief') {
    emit('from-brief');
  } else if (mode === 'race') {
    emit('race');
  }
};
document.addEventListener('chats:brief-beside', () => {
  const panel = document.querySelector('#brief-context-panel');
  panel.hidden = false;
  panel.innerHTML = `<h2>fix the redirect loop after google sign-in</h2><p>up next · glitch · high</p><h3>your lines <span>3</span></h3><p>happens right after google sign-in, never with email</p><p>only on the web build; android is fine</p><p>the second session check is the one that bounces</p>`;
});
listen(() => document.body.classList.toggle('pc-offline', state.offline));
const initial = new URLSearchParams(location.search).get('chat');
if (initial) openChat({ id: initial });

if (new URLSearchParams(location.search).has('fromJob')) {
  try {
    const context = JSON.parse(sessionStorage.getItem('brief.prototype.job-context') || 'null');
    if (context) {
      const field = document.querySelector('#chat-reply');
      field.value = context.summary?.includes('failed') ? 'the callback test fails after the redirect fix' : '';
      field.dispatchEvent(new Event('input'));
      const attachment = document.querySelector('#new-attached-brief');
      attachment.hidden = false;
      attachment.textContent =
        '$' + context.name + ' output · ' + (context.summary || '1 failed') + ' · ' + (context.lines || 13) + ' lines';
      attachment.title = context.log;
    }
  } catch {
    /* Local job context is optional. */
  }
}
