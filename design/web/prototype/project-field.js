import { state, kinds, icon, update, subscribe, mutate, toast } from './project-state.js';
import { normalizeEditor, insertEditorLine } from './capture-editor.js';
export function initProjectField() {
  const editor = document.querySelector('#editor'),
    expanded = document.querySelector('#project-capture'),
    prompt = document.querySelector('#capture-prompt'),
    drop = document.querySelector('#project-drop-button'),
    toolbar = document.querySelector('#project-format');
  let savedRange;
  editor.innerHTML = state.draft;
  normalizeEditor(editor);
  function show() {
    if (state.view === 'board') update({ view: 'state' });
    prompt.hidden = true;
    expanded.hidden = false;
    editor.focus();
  }
  function collapse() {
    if (!editor.textContent.trim()) {
      expanded.hidden = true;
      prompt.hidden = false;
    }
    toolbar.hidden = true;
  }
  function save() {
    normalizeEditor(editor);
    update({ draft: editor.innerHTML });
  }
  function render() {
    if (state.draft) {
      expanded.hidden = false;
      prompt.hidden = true;
    }
    if (state.draft !== editor.innerHTML) editor.innerHTML = state.draft;
    drop.disabled = !editor.textContent.trim();
    document.querySelector('#project-kinds').innerHTML = kinds
      .map(
        (kind) =>
          `<button type="button" class="chip" data-kind="${kind}" aria-pressed="${state.kind === kind}" tabindex="${state.kind === kind || (!state.kind && kind === kinds[0]) ? 0 : -1}">${icon('k-' + kind, 16)}${kind}</button>`,
      )
      .join('');
  }
  function format(command) {
    editor.focus();
    if (savedRange) {
      const selection = getSelection();
      selection.removeAllRanges();
      selection.addRange(savedRange);
    }
    document.execCommand(command);
    save();
  }
  function submit() {
    if (drop.disabled) return;
    const copy = document.createElement('div');
    copy.innerHTML = editor.innerHTML;
    copy.querySelectorAll('br').forEach((node) => node.replaceWith('\n'));
    copy.querySelectorAll('div,p').forEach((node) => node.append('\n'));
    const lines = copy.textContent
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
      before = state.draft,
      id = 'new-' + Date.now();
    mutate('filed to brief', () => {
      state.rows.unshift({
        id,
        title: lines[0],
        notes: lines.slice(1),
        kind: state.kind || 'idea',
        status: 'up next',
        meta:
          'now' +
          (lines.length > 1
            ? ' · ' + (lines.length - 1) + ' ' + (lines.length === 2 ? 'note' : 'notes')
            : ''),
        fresh: true,
      });
      state.draft = '';
    });
    const inserted = state.rows;
    toast('filed to brief', () => {
      update({ rows: inserted.filter((row) => row.id !== id), draft: before });
      editor.focus();
    });
    editor.innerHTML = '';
    collapse();
    prompt.focus();
    setTimeout(() => {
      const row = state.rows.find((row) => row.id === id);
      if (row) {
        row.fresh = false;
        update({ rows: state.rows });
      }
    }, 1200);
  }
  prompt.addEventListener('click', show);
  editor.addEventListener('input', save);
  drop.addEventListener('click', submit);
  editor.addEventListener('keydown', (event) => {
    if (event.isComposing) return;
    if (event.key === 'Enter') {
      event.preventDefault();
      if (event.shiftKey) {
        insertEditorLine(editor);
        save();
      } else submit();
    }
    if ((event.ctrlKey || event.metaKey) && ['b', 'i'].includes(event.key.toLowerCase())) {
      event.preventDefault();
      format(event.key.toLowerCase() === 'b' ? 'bold' : 'italic');
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      editor.blur();
      collapse();
    }
    if (event.key === 'Tab' && !event.shiftKey) {
      event.preventDefault();
      document.querySelector('#project-kinds [tabindex="0"]').focus();
    }
  });
  editor.addEventListener('paste', (event) => {
    event.preventDefault();
    document.execCommand('insertText', false, event.clipboardData.getData('text/plain'));
    save();
  });
  document.querySelector('#project-kinds').addEventListener('click', (event) => {
    const button = event.target.closest('[data-kind]');
    if (button) {
      update({ kind: state.kind === button.dataset.kind ? null : button.dataset.kind });
      document.querySelector(`[data-kind="${button.dataset.kind}"]`)?.focus();
    }
  });
  document.querySelector('#project-kinds').addEventListener('keydown', (event) => {
    const buttons = [...event.currentTarget.children],
      index = buttons.indexOf(document.activeElement);
    if (['ArrowLeft', 'ArrowRight'].includes(event.key)) {
      event.preventDefault();
      buttons[
        (index + (event.key === 'ArrowRight' ? 1 : -1) + buttons.length) % buttons.length
      ].focus();
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      submit();
    }
    if (event.key === 'Tab' && event.shiftKey) {
      event.preventDefault();
      editor.focus();
    }
  });
  toolbar.addEventListener('mousedown', (event) => event.preventDefault());
  toolbar.addEventListener('click', (event) => {
    const command = event.target.closest('[data-format]')?.dataset.format;
    if (command === 'copy') navigator.clipboard.writeText(getSelection().toString());
    else if (command) format(command);
  });
  document.addEventListener('selectionchange', () => {
    const selection = getSelection(),
      selected = selection?.toString() && editor.contains(selection.anchorNode);
    toolbar.hidden = !selected;
    if (selected) {
      savedRange = selection.getRangeAt(0).cloneRange();
      const rect = savedRange.getBoundingClientRect();
      toolbar.style.left = Math.min(innerWidth - 150, Math.max(8, rect.left)) + 'px';
      toolbar.style.top = rect.bottom + 8 + 'px';
    }
  });
  document.addEventListener('keydown', (event) => {
    if (
      event.key.toLowerCase() === 'n' &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.target.closest('input,textarea,[contenteditable]') &&
      !document.querySelector('dialog[open]')
    ) {
      event.preventDefault();
      show();
    }
  });
  subscribe(render);
  render();
  if (state.draft) {
    prompt.hidden = true;
    expanded.hidden = false;
  }
}
