import { state, icon, html, subscribe, update, toast, announce, fullMotion } from './brief-state.js';
import { thread, change, timeNow } from './thread-state.js';
export function initThreadLines() {
  const region = document.querySelector('#brief-lines');
  region.innerHTML = `<h2 class="sl" id="your-lines-title">your lines<span class="r" id="line-count"></span></h2><div id="thread-lines" role="list" aria-label="Your lines"></div><div id="picture-note-previews" hidden></div><button id="line-undo" hidden>undo <kbd>ctrl z</kbd></button><button class="al" id="line-start">add a line…<span>${icon('image', 16)}</span></button><div id="line-composer" hidden><div class="line-field"><textarea id="line-entry" rows="1" aria-label="Add a line" placeholder="add a line…"></textarea><button id="note-picture" aria-label="Add picture note">${icon('image', 16)}</button></div><p class="thread-hint">enter adds it · ctrl v or a drop: a picture note · esc leaves the field</p></div><input type="file" id="note-file" accept="image/*" multiple hidden><div class="drop-zone note-zone">drop on your lines<small>a picture note, at the end of the thread</small></div>`;
  const list = region.querySelector('#thread-lines'),
    entry = region.querySelector('#line-entry');
  const dialog = document.querySelector('#line-confirm'),
    menu = document.querySelector('#line-menu');
  const seen = new WeakSet();
  let focusId = thread.lines[0].id,
    removing,
    contextId;
  function render() {
    let captionId;
    for (const picture of state.pictureNotes)
      if (!seen.has(picture)) {
        seen.add(picture);
        const line = {
          id: crypto.randomUUID(),
          text: '',
          picture,
          captioning: true,
          fresh: true,
          time: timeNow(),
        };
        thread.lines.push(line);
        captionId = line.id;
        setTimeout(() => {
          line.fresh = false;
          list.querySelector(`[data-line="${line.id}"]`)?.classList.remove('new-line');
        }, 1200);
      }
    const focused = document.activeElement.closest('[data-line]')?.dataset.line;
    const focusedCaption = document.activeElement.dataset.caption;
    list.innerHTML = thread.lines
      .map(
        (line) =>
          `<article role="listitem" class="thread-line ${line.fresh ? 'new-line' : ''} ${line.picture ? 'picture-line' : ''}" tabindex="${line.id === focusId ? 0 : -1}" data-line="${line.id}"><div class="line-body">${line.picture ? `<img class="note-image" src="${html(line.picture.url)}" alt="${html(line.picture.name)}" />` : ''}${line.captioning ? `<input class="note-words" data-caption="${line.id}" aria-label="Picture note words" placeholder="say what it shows…" value="${html(line.text)}"><span class="thread-hint">enter keeps the words · esc leaves it without</span>` : `<span>${html(line.text)}</span>`}</div><span class="line-time">${line.time}</span><div class="line-quick"><button data-line-action="copy" aria-label="Copy line">${icon('copyi', 14)}</button><button data-line-action="remove" aria-label="Remove line">${icon('bin', 14)}</button></div></article>`,
      )
      .join('');
    region.querySelector('#line-count').textContent = thread.lines.length;
    region.querySelector('#line-undo').hidden = !thread.removed.length;
    if (captionId) list.querySelector(`[data-caption="${captionId}"]`).focus();
    else if (focusedCaption)
      list.querySelector(`[data-caption="${focusedCaption}"]`)?.focus({ preventScroll: true });
    else if (focused) list.querySelector(`[data-line="${focused}"]`)?.focus({ preventScroll: true });
  }
  function focusEntry() {
    region.querySelector('#line-start').hidden = true;
    region.querySelector('#line-composer').hidden = false;
    entry.focus();
  }
  function leave() {
    region.querySelector('#line-start').hidden = false;
    region.querySelector('#line-composer').hidden = true;
    region.querySelector('#line-start').focus();
  }
  function remove(id) {
    removing = id;
    const line = thread.lines.find((item) => item.id === id);
    dialog.querySelector('.line-quote').textContent = line.text || line.picture?.name;
    menu.hidden = true;
    dialog.showModal();
    dialog.querySelector('[data-keep-line]').focus();
  }
  function keep() {
    dialog.close();
    list.querySelector(`[data-line="${removing}"]`)?.focus();
  }
  async function confirmRemove() {
    dialog.close();
    const id = removing,
      index = thread.lines.findIndex((line) => line.id === id);
    const line = thread.lines[index],
      node = list.querySelector(`[data-line="${id}"]`);
    if (node && fullMotion())
      await node.animate(
        [
          { height: node.offsetHeight + 'px', opacity: 1 },
          { height: 0, padding: 0, opacity: 0 },
        ],
        { duration: 160, easing: 'ease-out' },
      ).finished;
    thread.removed.push({ line, index });
    focusId = thread.lines[index + 1]?.id || thread.lines[index - 1]?.id;
    change({ lines: thread.lines.filter((item) => item.id !== id) });
    list.querySelector(`[data-line="${focusId}"]`)?.focus();
    announce('line removed · undo stays until you leave the brief');
  }
  function undoLine() {
    const removed = thread.removed.pop();
    if (!removed) return false;
    thread.lines.splice(Math.min(removed.index, thread.lines.length), 0, removed.line);
    focusId = removed.line.id;
    update();
    list.querySelector(`[data-line="${focusId}"]`)?.focus();
    announce('line restored');
    return true;
  }
  async function copy(id) {
    const line = thread.lines.find((item) => item.id === id);
    try {
      await navigator.clipboard.writeText(line.text || line.picture?.name || '');
      toast('line copied');
    } catch {
      announce('clipboard unavailable');
    }
  }
  list.oninput = (event) => {
    if (event.target.dataset.caption)
      thread.lines.find((line) => line.id === event.target.dataset.caption).text = event.target.value;
  };
  list.onfocusin = (event) => {
    const row = event.target.closest('[data-line]');
    if (!row) return;
    focusId = row.dataset.line;
    list.querySelectorAll('[data-line]').forEach((node) => (node.tabIndex = node === row ? 0 : -1));
  };
  list.onclick = (event) => {
    const row = event.target.closest('[data-line]');
    if (!row) return;
    focusId = row.dataset.line;
    if (event.target.closest('[data-line-action="copy"]')) void copy(focusId);
    if (event.target.closest('[data-line-action="remove"]')) remove(focusId);
  };
  list.oncontextmenu = (event) => {
    const row = event.target.closest('[data-line]');
    if (!row) return;
    event.preventDefault();
    contextId = row.dataset.line;
    menu.hidden = false;
    menu.style.left =
      Math.max(8, Math.min(event.clientX || row.getBoundingClientRect().left, innerWidth - 180)) + 'px';
    menu.style.top =
      Math.max(8, Math.min(event.clientY || row.getBoundingClientRect().bottom, innerHeight - 100)) + 'px';
    menu.querySelector('button').focus();
  };
  list.onkeydown = (event) => {
    const caption = event.target.closest('[data-caption]');
    if (caption) {
      if (['Enter', 'Escape'].includes(event.key)) {
        event.preventDefault();
        event.stopPropagation();
        const line = thread.lines.find((item) => item.id === caption.dataset.caption);
        line.text = event.key === 'Enter' ? caption.value.trim() : '';
        line.captioning = false;
        update();
        list.querySelector(`[data-line="${line.id}"]`)?.focus();
      }
      return;
    }
    const row = event.target.closest('[data-line]');
    if (!row) return;
    if (['ArrowUp', 'ArrowDown'].includes(event.key)) {
      event.preventDefault();
      event.stopPropagation();
      const index = thread.lines.findIndex((line) => line.id === row.dataset.line);
      focusId =
        thread.lines[
          (index + (event.key === 'ArrowDown' ? 1 : -1) + thread.lines.length) % thread.lines.length
        ].id;
      list.querySelector(`[data-line="${focusId}"]`).focus();
    }
    if (event.key === 'Delete') {
      event.preventDefault();
      event.stopPropagation();
      remove(row.dataset.line);
    }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'c') {
      event.preventDefault();
      void copy(row.dataset.line);
    }
  };
  menu.onclick = (event) => {
    const action = event.target.closest('button')?.dataset.lineAction;
    if (!action) return;
    menu.hidden = true;
    if (action === 'remove') remove(contextId);
    else {
      void copy(contextId);
      list.querySelector(`[data-line="${contextId}"]`)?.focus();
    }
  };
  menu.onkeydown = (event) => {
    if (event.key === 'Escape') {
      menu.hidden = true;
      list.querySelector(`[data-line="${contextId}"]`)?.focus();
    }
    if (['ArrowUp', 'ArrowDown'].includes(event.key)) {
      event.preventDefault();
      const buttons = [...menu.querySelectorAll('button')];
      buttons[(buttons.indexOf(document.activeElement) + 1) % buttons.length].focus();
    }
    event.stopPropagation();
  };
  document.addEventListener('pointerdown', (event) => {
    if (!menu.contains(event.target)) menu.hidden = true;
  });
  dialog.querySelector('[data-keep-line]').onclick = keep;
  dialog.querySelector('[data-remove-line]').onclick = () => void confirmRemove();
  dialog.oncancel = (event) => {
    event.preventDefault();
    keep();
  };
  dialog.onkeydown = (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      void confirmRemove();
    }
  };
  region.querySelector('#line-start').onclick = focusEntry;
  region.querySelector('#line-undo').onclick = undoLine;
  entry.onkeydown = (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      leave();
    }
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      const text = entry.value.trim();
      if (!text) return;
      const line = { id: crypto.randomUUID(), text, time: timeNow(), fresh: true };
      entry.value = '';
      change({ lines: [...thread.lines, line] });
      entry.focus();
      setTimeout(() => {
        line.fresh = false;
        list.querySelector(`[data-line="${line.id}"]`)?.classList.remove('new-line');
      }, 1200);
    }
  };
  async function addPictures(files) {
    const pictures = [];
    for (const file of files)
      if (file?.type.startsWith('image/')) {
        const url = await new Promise((resolve) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.readAsDataURL(file);
        });
        pictures.push({ url, name: file.name || 'pasted picture' });
      }
    if (pictures.length) update({ pictureNotes: [...state.pictureNotes, ...pictures] });
  }
  entry.onpaste = (event) => {
    const files = [...event.clipboardData.items]
      .filter((item) => item.kind === 'file')
      .map((item) => item.getAsFile());
    if (files.length) {
      event.preventDefault();
      event.stopPropagation();
      void addPictures(files);
    }
  };
  region.querySelector('#note-picture').onclick = () => region.querySelector('#note-file').click();
  region.querySelector('#note-file').onchange = (event) => {
    void addPictures([...event.target.files]);
    event.target.value = '';
  };
  document.addEventListener(
    'keydown',
    (event) => {
      if (
        event.target.closest('input,textarea,select,[contenteditable]') ||
        document.querySelector('dialog[open]') ||
        !document.querySelector('#brief-popover').hidden
      )
        return;
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z' && thread.removed.length) {
        event.preventDefault();
        event.stopImmediatePropagation();
        undoLine();
      }
      if (!event.ctrlKey && !event.metaKey && event.key.toLowerCase() === 'l') {
        event.preventDefault();
        focusEntry();
      }
    },
    true,
  );
  subscribe(render);
  render();
  return { focusEntry };
}
