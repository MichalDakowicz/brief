import { html, icon, announce } from './chat-state.js';
export function initComposerMedia(api) {
  const { field, composer } = api;
  const filesNode = document.querySelector('#composer-files'),
    voice = document.querySelector('#composer-voice'),
    mic = document.querySelector('#composer-mic');
  const input = document.createElement('input');
  input.type = 'file';
  input.multiple = true;
  input.hidden = true;
  composer.append(input);
  const overlay = document.createElement('div');
  overlay.id = 'composer-drop';
  overlay.hidden = true;
  overlay.innerHTML = `${icon('plus', 26)}<b>drop to attach</b><span>pictures and files, up to 10 · they go with your next message</span>`;
  composer.append(overlay);
  document.querySelector('#composer-attach').onclick = () => input.click();
  function addFiles(files) {
    const room = 10 - api.attachments.length;
    const incoming = Array.from(files);
    if (incoming.length > room) announce('up to 10 attachments');
    api.attachments = [
      ...api.attachments,
      ...incoming.slice(0, room).map((file) => ({
        name: file.name,
        size: file.size,
        type: file.type,
        url: file.type.startsWith('image/') ? URL.createObjectURL(file) : '',
        file,
      })),
    ];
    renderFiles();
    api.sync();
    field.focus();
  }
  input.onchange = () => {
    addFiles(input.files);
    input.value = '';
  };
  function renderFiles() {
    filesNode.hidden = !api.attachments.length;
    filesNode.innerHTML = api.attachments
      .map(
        (file, i) =>
          `<div class="composer-attachment ${file.url ? 'picture-attachment' : ''}">${file.url ? `<img src="${file.url}" alt="${html(file.name)}">` : `${icon('file', 16)}<span>${html(file.name)}</span><em>${Math.max(1, Math.round(file.size / 1024))} kb</em>`}<button data-remove-attachment="${i}" aria-label="Remove ${html(file.name)}">${icon('x', 11)}</button></div>`,
      )
      .join('');
  }
  filesNode.onclick = (event) => {
    const button = event.target.closest('[data-remove-attachment]');
    if (!button) return;
    const [file] = api.attachments.splice(+button.dataset.removeAttachment, 1);
    if (file.url) URL.revokeObjectURL(file.url);
    renderFiles();
    api.sync();
    field.focus();
  };
  document.addEventListener('paste', (event) => {
    if (!event.target.closest('.chat-workspace')) return;
    const files = event.clipboardData?.files;
    if (files?.length) {
      event.preventDefault();
      addFiles(files);
    }
  });
  let depth = 0;
  document.addEventListener('dragenter', (event) => {
    if (event.dataTransfer?.types.includes('Files')) {
      event.preventDefault();
      depth++;
      overlay.hidden = false;
    }
  });
  document.addEventListener('dragover', (event) => {
    if (event.dataTransfer?.types.includes('Files')) {
      event.preventDefault();
      event.dataTransfer.dropEffect = 'copy';
    }
  });
  document.addEventListener('dragleave', () => {
    depth = Math.max(0, depth - 1);
    if (!depth) overlay.hidden = true;
  });
  document.addEventListener('drop', (event) => {
    if (!event.dataTransfer?.files.length) return;
    event.preventDefault();
    depth = 0;
    overlay.hidden = true;
    addFiles(event.dataTransfer.files);
  });
  let saved = '',
    started = 0,
    timer;
  function toggleVoice(cancel = false) {
    if (api.listening) {
      api.listening = false;
      clearInterval(timer);
      voice.hidden = true;
      field.hidden = false;
      field.value =
        saved + (cancel ? '' : (saved ? ' ' : '') + 'and keep the old route behind a flag for a week');
      mic.innerHTML = icon('mic', 17);
      mic.setAttribute('aria-label', 'Dictate');
      api.sync();
      field.focus();
      announce(cancel ? 'dictation discarded' : 'dictation added to draft · not sent');
      return;
    }
    api.listening = true;
    saved = field.value;
    started = Date.now();
    field.hidden = true;
    voice.hidden = false;
    voice.innerHTML = `<div class="composer-wave" aria-hidden="true">${[8, 14, 21, 12, 18, 9, 22, 13, 17, 10, 20, 14, 8, 18, 22, 11, 16, 9, 20, 14].map((height, i) => `<i style="height:${height}px;animation-delay:${i * 35}ms"></i>`).join('')}</div><span>listening · <time>0:00</time></span>`;
    timer = setInterval(() => {
      const seconds = Math.floor((Date.now() - started) / 1000);
      voice.querySelector('time').textContent =
        `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
    }, 1000);
    mic.innerHTML = icon('stop', 15);
    mic.setAttribute('aria-label', 'Stop listening');
    mic.focus();
    api.sync();
    announce('dictation preview · simulated voice, no microphone is recorded');
  }
  mic.onclick = () => toggleVoice();
  document.addEventListener(
    'keydown',
    (event) => {
      if (document.querySelector('dialog[open]')) return;
      if (event.ctrlKey && event.key.toLowerCase() === 'm') {
        event.preventDefault();
        event.stopImmediatePropagation();
        toggleVoice();
      }
      if (api.listening && event.key === 'Escape') {
        event.preventDefault();
        event.stopImmediatePropagation();
        toggleVoice(true);
      }
    },
    true,
  );
  window.addEventListener('pagehide', () => clearInterval(timer));
  return { renderFiles };
}
