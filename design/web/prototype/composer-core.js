import { chat, html, icon, update, subscribe, announce, boundary } from './chat-state.js';
import { initComposerPickers } from './composer-pickers.js';
import { initComposerOptions } from './composer-options.js';
import { initComposerMedia } from './composer-media.js';

export function initComposer(waiting, config = {}) {
  const composer = document.querySelector('#chat-composer');
  const field = document.querySelector('#chat-reply');
  const tools = composer.querySelector('.composer-tools');
  tools.innerHTML = `<button id="composer-attach" aria-label="Attach picture or file">${icon('plus', 17)}</button><button id="composer-access" class="text-tool" aria-label="Access">${icon('shield', 12)}<span>full</span></button><button id="composer-model" class="text-tool" aria-label="Model">opus 5.5${icon('chevd', 11)}</button><button id="composer-effort" class="text-tool" aria-label="Effort">high${icon('chevd', 11)}</button><span class="spacer"></span><span id="composer-hint"></span><button id="composer-mic" aria-label="Dictate">${icon('mic', 17)}</button><button id="chat-send" aria-label="Send reply" disabled>${icon('send', 18)}</button>`;
  composer.insertAdjacentHTML(
    'afterbegin',
    '<div id="composer-files" hidden></div><div id="composer-voice" hidden></div>',
  );
  field.insertAdjacentHTML('afterend', '<div id="composer-tokens" hidden></div>');
  composer.insertAdjacentHTML('beforebegin', '<div id="composer-popover" hidden></div>');
  composer.insertAdjacentHTML(
    'beforebegin',
    '<div id="composer-queue" role="list" aria-label="Queued messages" hidden></div>',
  );
  field.setAttribute('aria-describedby', 'composer-key-help');
  composer.insertAdjacentHTML(
    'beforeend',
    '<span id="composer-key-help" class="sr-only">Enter sends, or queues while running. Shift Enter inserts a new line. Control Enter steers while running. Arrow Up edits the last queued message. Dollar, at and slash open pickers. Control M dictates.</span>',
  );
  const tab = document.querySelector('.brief-tabs [role="tab"]');
  tab.insertAdjacentHTML('beforeend', '<span id="composer-draft-dot" aria-label="A draft" hidden></span>');
  const sendButton = document.querySelector('#chat-send');
  const key = config.draftKey || 'brief.prototype.w602.fix-redirect-loop.michu-pc';
  const queue = [];
  let attachments = [],
    listening = false;
  const api = {
    config,
    field,
    composer,
    queue,
    get attachments() {
      return attachments;
    },
    set attachments(value) {
      attachments = value;
    },
    get listening() {
      return listening;
    },
    set listening(value) {
      listening = value;
    },
    sync,
    send,
  };
  const pickers = initComposerPickers(api);
  const options = initComposerOptions(api);
  const media = initComposerMedia(api);
  function save() {
    try {
      localStorage.setItem(key, field.value);
    } catch {
      /* Memory draft still works. */
    }
  }
  function sync() {
    chat.draft = field.value;
    save();
    sendButton.disabled = listening || (!field.value.trim() && !attachments.length);
    document.querySelector('#composer-draft-dot').hidden = !field.value.trim() && !attachments.length;
    field.style.height = 'auto';
    field.style.height = Math.min(140, Math.max(22, field.scrollHeight)) + 'px';
    const lines = [];
    for (const title of [
      'fix the redirect loop',
      'rail icons at 20 px',
      'share sheet loses the kind',
      'which auth provider?',
      'swipe between projects',
      'a solar panel readout on the dashboard',
    ]) {
      if (field.value.includes('$' + title))
        lines.push(`<b>$</b>${html(title)} · attaches the brief; claude claims it`);
    }
    for (const path of [
      'src/lib/session.ts',
      'src/lib/sessionStore.ts',
      'src/hooks/useSession.ts',
      'tests/session.test.ts',
    ]) {
      if (field.value.includes('@' + path)) lines.push(`<b>@</b>${path} · claude reads it first`);
    }
    if (/\/test\b/.test(field.value)) lines.push('<b>/</b>test · runs npm test as a job');
    for (const color of new Set(field.value.match(/#[\da-f]{6}\b/gi) || []))
      lines.push(
        `<i class="token-swatch" style="background:${color}"></i>${color} · sent as is, drawn as a swatch`,
      );
    const tokens = document.querySelector('#composer-tokens');
    tokens.hidden = !lines.length;
    tokens.innerHTML = lines.map((line) => `<div>${line}</div>`).join('');
    document.querySelector('#composer-hint').textContent = listening
      ? 'ctrl m stops · esc throws it away'
      : config.hint
        ? config.hint()
        : chat.run === 'running'
          ? queue.length && !field.value
            ? '↑ edits the last one · enter queues'
            : 'enter queues · ctrl enter steers it in now'
          : 'enter sends · shift enter a new line';
    pickers.inspect();
  }
  function renderQueue() {
    const tray = document.querySelector('#composer-queue');
    tray.hidden = !queue.length;
    tray.innerHTML = queue
      .map(
        (item, i) =>
          `<div class="queued-line" role="listitem">${icon('later', 13)}<span>${html(item.text || item.attachments.map((file) => file.name).join(', '))}</span><div><button data-queue-steer="${i}" title="steer · ctrl enter">${icon('reply', 12)}steer<kbd>ctrl enter</kbd></button><button data-queue-drop="${i}" title="drop queued message" aria-label="Drop queued message ${i + 1}">${icon('bin', 13)}</button><button data-queue-more="${i}" title="more queued message actions" aria-label="More queued message ${i + 1}">${icon('more', 13)}</button></div></div>`,
      )
      .join('');
    sync();
  }
  function accepted(item, steer = false) {
    if (config.onSend && config.newChat) return config.onSend(item);
    update({
      extraMessages: [...chat.extraMessages, item],
      ...(waiting.isWaiting() ? {} : { run: 'running', mode: 'run' }),
    });
    const scenario = document.querySelector('#chat-scenario');
    if (scenario) scenario.value = chat.mode;
    boundary(steer ? 'steer this turn · prototype' : 'send reply · prototype', {
      text: item.text,
      files: item.attachments.map(({ name, size, type }) => ({
        name,
        size,
        type,
      })),
    });
  }
  function send(steer = false) {
    if (listening || (!field.value.trim() && !attachments.length)) return;
    const item = { text: field.value.trim(), attachments: [...attachments] };
    const starting = config.newChat && config.onSend;
    if (starting && config.onSend(item) === false) return;
    field.value = '';
    attachments = [];
    media.renderFiles();
    pickers.close();
    if (starting) {
      // The new-chat controller accepted this first message.
    } else if (chat.run === 'running' && !steer) {
      queue.push(item);
      renderQueue();
      announce('queued for after this turn');
    } else accepted(item, steer);
    sync();
    field.focus();
  }
  function editQueued(i) {
    const item = queue[i];
    if (!item) return;
    if (field.value || attachments.length) {
      announce('send or clear the current draft before editing a queued message');
      return;
    }
    queue.splice(i, 1);
    field.value = item.text;
    attachments = item.attachments;
    renderQueue();
    media.renderFiles();
    field.focus();
  }
  document.querySelector('#composer-queue').onclick = (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    const d = button.dataset;
    if (d.queueSteer !== undefined) {
      const [item] = queue.splice(+d.queueSteer, 1);
      accepted(item, true);
    }
    if (d.queueDrop !== undefined) queue.splice(+d.queueDrop, 1);
    if (d.queueMore !== undefined)
      options.queueMenu(
        button,
        () => editQueued(+d.queueMore),
        () => {
          queue.splice(+d.queueMore, 1);
          renderQueue();
        },
      );
    renderQueue();
  };
  document.querySelector('#composer-queue').onkeydown = (event) => {
    if (event.ctrlKey && event.key === 'Enter') {
      event.preventDefault();
      event.target.closest('.queued-line')?.querySelector('[data-queue-steer]').click();
    }
  };
  field.oninput = sync;
  field.onclick = () => pickers.inspect();
  field.onkeydown = (event) => {
    if (pickers.key(event)) return;
    if (event.key === 'ArrowUp' && !field.value && !listening) {
      event.preventDefault();
      editQueued(queue.length - 1);
    }
    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      event.stopPropagation();
      send(event.ctrlKey || event.metaKey);
    }
  };
  sendButton.onclick = () => send();
  let previousRun = chat.run;
  subscribe(() => {
    if (chat.run === 'done' && previousRun === 'running' && queue.length) {
      previousRun = chat.run;
      accepted(queue.shift());
      renderQueue();
    }
    previousRun = chat.run;
    sync();
  });
  try {
    field.value = localStorage.getItem(key) || '';
  } catch {
    /* Empty initial draft. */
  }
  sync();
}
