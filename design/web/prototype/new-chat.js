import { state, rows, projects, change, listen, emit, html, icon, announce } from './chats-state.js';
import { chat, update, subscribe } from './chat-state.js';
import { initComposer } from './composer-core.js';
import { initNewChatPickers } from './new-chat-pickers.js';
import { initNewChatModels } from './new-chat-models.js';
export function initNewChat() {
  const config = { newChat: true, agent: 'claude', draftKey: 'brief.prototype.w702.new-chat', onSend: start };
  let offlineMessage;
  try {
    offlineMessage = JSON.parse(localStorage.getItem('brief.w702.offline-message') || 'null');
  } catch {}
  if (offlineMessage) state.offline = true;
  let project = projects[0],
    folder = project[1],
    pending = false,
    started = false;
  try {
    project = projects.find((row) => row[0] === localStorage.getItem('brief.w702.project')) || projects[0];
    folder = project[1];
  } catch {}
  const greeting = document.querySelector('#new-greeting'),
    context = document.querySelector('#new-context');
  chat.run = 'done';
  initComposer({ isWaiting: () => false }, config);
  initNewChatModels(config);
  document.querySelector('#chat-reply').placeholder = 'do anything, or type $ @ /';
  const picker = initNewChatPickers({
    get project() {
      return project;
    },
    get folder() {
      return folder;
    },
    setProject(value) {
      project = value;
      try {
        localStorage.setItem('brief.w702.project', value?.[0] || '');
      } catch {}
      folder = value?.[1] || '';
      pending = false;
      render();
    },
    setFolder(value, needsTrust) {
      folder = value;
      pending = needsTrust;
      render();
    },
    setPending(value) {
      pending = value;
      render();
    },
    context,
  });
  function render() {
    if (!state.newChat) return;
    if (started) return;
    greeting.hidden = started;
    greeting.innerHTML = `<div class="greeting-mark"><svg class="brief-brand" width="25" height="25" viewBox="0 0 120 120" aria-hidden="true"><path class="brand-sheet" d="M84 12H20A8 8 0 0 0 12 20V100A8 8 0 0 0 20 108H100A8 8 0 0 0 108 100V36"/><path class="brand-corner" d="M84 12H108V36"/><path d="M62 79H88"/></svg></div><h1>what should we work on${project ? ` in <button id="greeting-project">${html(project[0])}</button>` : ''}?</h1>`;
    greeting.querySelector('button')?.addEventListener('click', () => picker.openProject());
    context.hidden = started;
    context.innerHTML = `<button id="new-project" class="${project ? '' : 'empty'}" role="combobox" aria-expanded="false" aria-label="Project">${icon('proj', 15)}${html(project?.[0] || 'no project')}</button><button id="new-folder" class="${pending ? 'pending' : folder ? '' : 'empty'}" role="combobox" aria-expanded="false" aria-label="Working folder on michu-pc">${icon('fopen', 15)}<em>${html(folder || 'pick a folder')}</em></button><span>${pending ? 'confirm it on michu-pc’s screen' : 'runs on michu-pc'}</span>`;
    context.querySelector('#new-project').onclick = () => picker.openProject();
    context.querySelector('#new-folder').onclick = () => picker.openFolder();
    document.querySelector('#new-title').textContent = started ? 'fix the redirect loop' : 'new chat';
    document.querySelector('#new-meta').textContent =
      `michu-pc · ${state.offline ? 'offline 20m' : pending ? 'waiting for trust' : 'ready'}`;
    config.hint = () =>
      pending
        ? 'starts once michu-pc trusts it'
        : state.offline
          ? 'enter saves it · it starts when michu-pc is back'
          : 'enter starts it · shift enter a new line';
    document.querySelector('#chat-reply').dispatchEvent(new Event('input'));
  }
  function start(item) {
    if (!folder) {
      picker.openFolder();
      return false;
    }
    if (pending) {
      announce('waiting for michu-pc to trust this folder');
      return false;
    }
    started = true;
    if (state.offline) {
      try {
        localStorage.setItem(
          'brief.w702.offline-message',
          JSON.stringify({ text: item.text, folder, project: project?.[0], agent: config.agent }),
        );
      } catch {}
    }
    document.querySelector('#new-run-stop').hidden = false;
    greeting.hidden = true;
    context.hidden = true;
    const title = item.text.slice(0, 50) || 'new chat';
    document.querySelector('#new-title').textContent = title;
    document.querySelector('#new-meta').textContent =
      `${project?.[0] || 'no project'} · ${config.agent || 'claude'} · michu-pc`;
    const log = document.querySelector('#new-log');
    log.hidden = false;
    log.innerHTML = `<div class="new-user-turn">${item.attachments.map((file) => (file.url ? `<img src="${file.url}" alt="${html(file.name)}">` : `<span>${html(file.name)}</span>`)).join('')}<span>${html(item.text).replace(/\n/g, '<br>')}</span></div><div class="new-starting">${icon(state.offline ? 'offline' : 'arcs', 14)}${state.offline ? 'saved · starts when michu-pc is back' : `${config.agent || 'claude'} starting on michu-pc · ${html(folder)}`}</div>`;
    const row = {
      id: 'new-' + Date.now(),
      title,
      project: project?.[0] || 'no project',
      agent: config.agent || 'claude',
      group: 'on it',
      meta: state.offline
        ? 'saved · waiting for michu-pc'
        : `${project?.[0] || 'no project'} · ${config.agent || 'claude'} · starting`,
    };
    rows.unshift(row);
    change({ selected: row.id });
    document.querySelector('.brief-tabs [role="tab"]>span.tab-label').textContent = title;
    document.querySelector('#chat-reply').placeholder = 'reply to ' + (config.agent || 'claude') + '…';
    config.newChat = false;
    config.hint = () =>
      state.offline
        ? 'enter saves it · it starts when michu-pc is back'
        : 'enter queues · ctrl enter steers it in now';
    update({ run: 'running' });
    announce(state.offline ? 'saved locally for michu-pc' : 'starting on michu-pc · prototype');
    return true;
  }
  document.addEventListener('chats:new', () => {
    document.querySelector('#new-run-stop').hidden = true;
    document.querySelector('#new-attached-brief').hidden = true;
    document.querySelector('#brief-context-panel').hidden = true;
    state.newChat = true;
    started = false;
    config.newChat = true;
    change({ selected: null });
    document.querySelector('#chat-frame').hidden = true;
    document.querySelector('#new-panel').hidden = false;
    document.querySelector('#saved-panel').hidden = true;
    document.querySelector('#race-panel').hidden = true;
    document.querySelector('#new-log').hidden = true;
    document.querySelector('.tab-label').textContent = 'new chat';
    update({ run: 'done' });
    render();
    document.querySelector('#chat-reply').focus();
  });
  document.addEventListener('chats:from-brief', () => {
    emit('new');
    project = projects[0];
    folder = project[1];
    render();
    const field = document.querySelector('#chat-reply');
    field.value = 'fix the redirect loop';
    field.dispatchEvent(new Event('input'));
    document.querySelector('#new-attached-brief').hidden = false;
    emit('brief-beside');
  });
  document.addEventListener('chats:trusted', () => {
    pending = false;
    render();
    announce('michu-pc confirmed folder · ready');
  });
  let wasOffline = state.offline;
  listen(() => {
    if (wasOffline && !state.offline && started) {
      document.querySelector('.new-starting').textContent =
        `${config.agent} starting on michu-pc · ${folder}`;
      const row = rows.find((row) => row.id === state.selected);
      if (row?.meta.startsWith('saved')) row.meta = `${row.project} · ${row.agent} · starting`;
      try {
        localStorage.removeItem('brief.w702.offline-message');
      } catch {}
      announce('michu-pc back · saved message starting');
    }
    wasOffline = state.offline;
    render();
  });
  subscribe(() => {
    if (!started || !state.newChat) return;
    const log = document.querySelector('#new-log');
    log.querySelectorAll('.new-follow-up').forEach((node) => node.remove());
    for (const item of chat.extraMessages)
      log.insertAdjacentHTML(
        'beforeend',
        `<div class="new-user-turn new-follow-up">${html(typeof item === 'string' ? item : item.text)}</div>`,
      );
  });
  document.querySelector('#new-more').onclick = () => emit('boundary', { action: 'chat menu · W1201' });
  document.querySelector('#new-run-stop').onclick = () => {
    update({ run: 'stopped' });
    document.querySelector('#new-run-stop').hidden = true;
    document.querySelector('.new-starting').textContent = 'stopped by you · the files stay as they are';
    document.querySelector('#chat-reply').focus();
  };
  render();
  if (offlineMessage) {
    project = projects.find((row) => row[0] === offlineMessage.project) || null;
    folder = offlineMessage.folder;
    config.agent = offlineMessage.agent || 'claude';
    start({ text: offlineMessage.text, attachments: [] });
  }
  return { render };
}
