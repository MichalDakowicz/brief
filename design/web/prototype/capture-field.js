import { normalizeEditor, insertEditorLine } from './capture-editor.js';
import { state, change, subscribe, lines, drop, announce } from './capture-state.js';
import { initCrop } from './capture-picture.js';
export function initField() {
  const editor = document.querySelector('#editor');
  if (!editor) return;
  const hint = document.querySelector('#return-hint');
  const button = document.querySelector('#drop');
  const toolbar = document.querySelector('#format');
  let splitQuestion = false,
    savedRange;
  const picture = initCrop();
  function saveDraft() {
    normalizeEditor(editor);
    change({ draft: editor.innerHTML });
  }
  function render() {
    if (editor.innerHTML !== state.draft) editor.innerHTML = state.draft;
    editor.classList.toggle('raw', state.raw);
    document.querySelector('#mode').setAttribute('aria-pressed', String(state.raw));
    document
      .querySelector('#mode')
      .setAttribute('aria-label', state.raw ? 'raw list' : 'one thought');
    document.querySelector('#mode').innerHTML = state.raw
      ? document.querySelector('#mode').dataset.rawIcon
      : document.querySelector('#mode').dataset.thoughtIcon;
    const count = lines().length;
    button.disabled = !count && !state.picture;
    button.querySelector('span').textContent = state.raw && count > 1 ? `drop ${count}` : 'drop';
    const offline = document.querySelector('#offline').checked;
    const selected = !!getSelection()?.toString() && editor.contains(getSelection()?.anchorNode);
    hint.innerHTML = splitQuestion
      ? `${count} lines pasted · split them? <button id="split-list">split <kbd>tab</kbd></button><button id="keep-notes">keep as notes <kbd>esc</kbd></button>`
      : offline
        ? "saved in this browser · it syncs when you're back"
        : selected
          ? '<kbd>ctrl b</kbd> bold · <kbd>ctrl i</kbd> italic'
          : document.activeElement !== editor
            ? '<kbd>n</kbd> or click to start'
            : state.raw
              ? `<kbd>enter</kbd> next line · <kbd>ctrl enter</kbd> drops ${count || ''}`
              : '<kbd>enter</kbd> drops · <kbd>shift enter</kbd> a note';
    document.querySelector('#attachment').hidden = !state.picture;
    if (state.picture) document.querySelector('#attachment img').src = state.picture;
  }
  editor.innerHTML = state.draft;
  normalizeEditor(editor);
  change({ draft: editor.innerHTML });
  editor.addEventListener('input', () => {
    saveDraft();
  });
  editor.addEventListener('focus', render);
  editor.addEventListener('blur', () => {
    toolbar.hidden = true;
    render();
  });
  function resolveSplit(raw) {
    splitQuestion = false;
    change({ raw });
    editor.focus();
  }
  hint.addEventListener('click', (event) => {
    if (event.target.closest('#split-list')) resolveSplit(true);
    if (event.target.closest('#keep-notes')) resolveSplit(false);
  });
  function format(command) {
    editor.focus();
    if (savedRange) {
      const selection = getSelection();
      selection.removeAllRanges();
      selection.addRange(savedRange);
    }
    document.execCommand(command);
    saveDraft();
  }
  editor.addEventListener('keydown', (event) => {
    if (event.isComposing) return;
    if (event.key === 'Tab' && !event.shiftKey && !splitQuestion) {
      const next = document.querySelector('#projects [tabindex="0"]');
      if (next) {
        event.preventDefault();
        next.focus();
        return;
      }
    }
    if (splitQuestion && ['Tab', 'Escape'].includes(event.key)) {
      event.preventDefault();
      resolveSplit(event.key === 'Tab');
      return;
    }
    if ((event.ctrlKey || event.metaKey) && ['b', 'i'].includes(event.key.toLowerCase())) {
      event.preventDefault();
      format(event.key.toLowerCase() === 'b' ? 'bold' : 'italic');
    }
    if (
      event.key === 'Enter' &&
      !event.shiftKey &&
      (!state.raw || event.ctrlKey || event.metaKey)
    ) {
      event.preventDefault();
      drop();
    } else if (event.key === 'Enter') {
      event.preventDefault();
      insertEditorLine(editor);
      saveDraft();
    }
    if (event.key === 'Escape') {
      editor.blur();
      toolbar.hidden = true;
    }
  });
  editor.addEventListener('paste', (event) => {
    const image = [...event.clipboardData.items].find((item) => item.type.startsWith('image/'));
    if (image) {
      event.preventDefault();
      picture.open(image.getAsFile());
      return;
    }
    const text = event.clipboardData.getData('text/plain');
    event.preventDefault();
    document.execCommand('insertText', false, text);
    splitQuestion = text.split(/\r?\n/).filter((line) => line.trim()).length > 1 && !state.raw;
    saveDraft();
  });
  document.addEventListener('selectionchange', () => {
    const selection = getSelection();
    const selected = selection?.toString() && editor.contains(selection.anchorNode);
    toolbar.hidden = !selected;
    if (selected) {
      savedRange = selection.getRangeAt(0).cloneRange();
      const box = savedRange.getBoundingClientRect();
      toolbar.style.left = `${Math.max(8, Math.min(box.left, innerWidth - 160))}px`;
      toolbar.style.top = `${box.bottom + 8}px`;
    }
    render();
  });
  toolbar.addEventListener('mousedown', (event) => event.preventDefault());
  toolbar.addEventListener('click', (event) => {
    const command = event.target.closest('[data-format]')?.dataset.format;
    if (command === 'copy')
      navigator.clipboard.writeText(getSelection().toString()).then(() => announce('copied'));
    else if (command) format(command);
  });
  document.querySelector('#mode').addEventListener('click', () => {
    change({ raw: !state.raw });
    const label = document.querySelector('#mode-label');
    label.textContent = state.raw ? 'raw list' : 'one thought';
    label.hidden = false;
    setTimeout(() => (label.hidden = true), 1400);
    editor.focus();
  });
  button.addEventListener('click', drop);
  document.querySelector('#offline').addEventListener('change', render);
  document
    .querySelector('#add-picture')
    .addEventListener('click', () => document.querySelector('#picture-file').click());
  document.querySelector('#picture-file').addEventListener('change', (event) => {
    if (event.target.files[0]) picture.open(event.target.files[0]);
    event.target.value = '';
  });
  document
    .querySelector('#remove-picture')
    .addEventListener('click', () => change({ picture: null }));
  let dragDepth = 0;
  document.addEventListener('dragenter', (event) => {
    if (event.dataTransfer.types.includes('Files')) {
      event.preventDefault();
      dragDepth++;
      document.querySelector('#drop-zone').hidden = false;
    }
  });
  document.addEventListener('dragover', (event) => {
    if (event.dataTransfer.types.includes('Files')) event.preventDefault();
  });
  document.addEventListener('dragleave', () => {
    if (--dragDepth <= 0) {
      dragDepth = 0;
      document.querySelector('#drop-zone').hidden = true;
    }
  });
  document.addEventListener('drop', (event) => {
    if (!event.dataTransfer.types.includes('Files')) return;
    event.preventDefault();
    dragDepth = 0;
    document.querySelector('#drop-zone').hidden = true;
    const file = [...event.dataTransfer.files].find((file) => file.type.startsWith('image/'));
    if (file) picture.open(file);
  });
  document.addEventListener('keydown', (event) => {
    if (
      event.key.toLowerCase() === 'n' &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.target.closest('input,textarea,[contenteditable="true"]') &&
      !document.querySelector('dialog[open]')
    ) {
      event.preventDefault();
      editor.focus();
    }
  });
  subscribe(render);
  render();
  editor.focus();
}
