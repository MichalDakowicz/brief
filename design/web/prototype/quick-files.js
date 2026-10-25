import { sampleFiles, samplePicture } from './quick-samples.js';
import { $, $$, state, fragment, button, draft, announce } from './quick-model.js';
import { save } from './quick-store.js';
import { renderDialog, renderBackground } from './quick-view.js';
import { openQuick, closeQuick, submit, saveDraft } from './quick-actions.js';
import { initPictureCrop } from './picture-crop.js';

let crop,
  cropIndex = 0,
  dragging = false,
  simulated = false,
  filesOver = [],
  oldWide,
  depth = 0;
async function fileRecord(file) {
  const record = { name: file.name || 'pasted picture', type: file.type, size: file.size, blob: file };
  if (file.type.startsWith('image/')) {
    const url = URL.createObjectURL(file),
      image = new Image();
    image.src = url;
    try {
      await image.decode();
      record.label = `${record.name} · ${image.naturalWidth} × ${image.naturalHeight}`;
    } catch {
      record.label = record.name;
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  return record;
}
export async function attach(files) {
  const records = await Promise.all([...files].map(fileRecord));
  state.files.push(...records);
  openQuick();
  await save('draft', draft());
}
export async function pasteText(value) {
  const urls = [...value.matchAll(/https?:\/\/[^\s<>]+/g)].map((match) => match[0]);
  let remaining = value;
  urls.forEach((url) => {
    let parsed;
    try {
      parsed = new URL(url);
    } catch {
      return;
    }
    state.links.push({
      url,
      domain: parsed.hostname + parsed.pathname.replace(/\/$/, ''),
      title:
        url === 'https://auth0.com/blog'
          ? 'Redirect loops in OAuth callbacks'
          : parsed.hostname + parsed.pathname,
    });
    remaining = remaining.replace(url, '');
  });
  if (remaining.trim()) state.text += (state.text ? '\n' : '') + remaining.trim();
  openQuick();
  await save('draft', draft());
}
export async function scene(value) {
  if (value === 'drag') {
    await closeQuick();
    beginDrag(sampleFiles().slice(0, 2), true);
    return;
  }
  state.text = '';
  state.files = [];
  state.links = [];
  state.kind = null;
  state.mode = 'one';
  if (value === 'link') {
    state.context = 'inbox';
    state.projects = [];
    renderBackground();
    await pasteText('https://auth0.com/blog');
  } else {
    state.context = 'brief';
    state.projects = ['brief'];
    renderBackground();
    if (value === 'picture')
      state.files = [
        { name: 'screenshot 14:02.png', type: 'image/png', label: 'screenshot 14:02 · 1440 × 900', size: 0 },
      ];
    if (value === 'files') state.files = sampleFiles();
    openQuick();
    saveDraft();
  }
}
function beginDrag(files, simulation = false) {
  if (dragging) return;
  dragging = true;
  simulated = simulation;
  filesOver = files;
  oldWide = state.wide;
  state.wide = innerWidth >= 1024;
  document.body.classList.add('quick-dragging');
  renderBackground();
  const host = $('#quick-drag');
  host.replaceChildren(fragment('zone'), fragment('ghost'), fragment('pin-label'));
  host.hidden = false;
  $('.dz11w', host).removeAttribute('style');
  $('.gh11w', host).removeAttribute('style');
  $('.tg11w', host).hidden = true;
  const count = Math.max(files.length, 1);
  $('.dz11w > span', host).textContent =
    `${count} files · it opens the quick dump with them, in ${state.context === 'brief' ? 'brief' : 'to brief'}`;
  const ghost = $('.gh11w .c', host);
  [...ghost.childNodes]
    .filter((node) => node.nodeType === Node.TEXT_NODE)
    .forEach((node) => (node.textContent = files[0]?.name || `${count} files`));
  $('.n', ghost).textContent = count;
  host.style.pointerEvents = 'none';
  if (simulation) {
    button($('.dz11w', host), 'Let go for a new brief');
    $('.dz11w', host).style.pointerEvents = 'auto';
  }
  moveDrag({ clientX: innerWidth * 0.65, clientY: innerHeight * 0.65 });
  announce('let go for a new brief, or onto a project');
}
function endDrag() {
  if (!dragging) return;
  dragging = false;
  simulated = false;
  depth = 0;
  $('#quick-drag').hidden = true;
  document.body.classList.remove('quick-dragging');
  state.wide = oldWide;
  renderBackground();
}
function pinAt(event) {
  return document.elementFromPoint(event.clientX, event.clientY)?.closest('[data-project]');
}
function moveDrag(event) {
  if (!dragging) return;
  const pin = pinAt(event);
  $$('.pins [data-project]').forEach((node) => node.classList.toggle('dtw2', node === pin));
  const ghost = $('.gh11w', $('#quick-drag'));
  ghost.style.left = `${Math.min(event.clientX + 14, innerWidth - 220)}px`;
  ghost.style.top = `${event.clientY + 12}px`;
  const label = $('.tg11w', $('#quick-drag'));
  label.hidden = !pin;
  $('.dz11w').classList.toggle('dim', Boolean(pin));
  if (pin) {
    label.replaceChildren(
      fragment('pin-label').firstElementChild.firstElementChild.cloneNode(true),
      document.createTextNode(`into ${pin.dataset.project} · ${filesOver.length} files`),
    );
    label.style.left = `${event.clientX + 14}px`;
    label.style.top = `${event.clientY - 26}px`;
    announce(`into ${pin.dataset.project}`);
  }
}
async function release(files, project = null) {
  endDrag();
  if (project) {
    const records = await Promise.all(
      [...files].map((file) => (file instanceof File ? fileRecord(file) : file)),
    );
    await submit({ project, files: records });
  } else if (files[0] instanceof File) await attach(files);
  else {
    state.files.push(...files);
    openQuick();
    saveDraft();
  }
}
export async function wireFiles() {
  const response = await fetch('picture-crop.html');
  $('#quick-crop-host').innerHTML = await response.text();
  crop = initPictureCrop({
    announce,
    onAccept: async (data) => {
      const file = state.files[cropIndex];
      if (!file) return;
      const blob = await (await fetch(data)).blob();
      const cropped = await fileRecord(new File([blob], file.name, { type: blob.type }));
      const index = state.files.indexOf(file);
      if (index < 0) return;
      state.files[index] = cropped;
      renderDialog(true);
      saveDraft();
    },
    onClose: () => $('#quick-editor')?.focus(),
  });
  $('#quick').addEventListener('click', async (event) => {
    if (event.target.closest('.hr .pic')) $('#quick-picker').click();
    const remove = event.target.closest('[data-remove-file]');
    if (remove) {
      state.files.splice(+remove.dataset.removeFile, 1);
      renderDialog(true);
      saveDraft();
    }
    const link = event.target.closest('[data-remove-link]');
    if (link) {
      state.links.splice(+link.dataset.removeLink, 1);
      renderDialog(true);
      saveDraft();
    }
    const cropButton = event.target.closest('[data-crop]');
    if (cropButton) {
      cropIndex = +cropButton.dataset.crop;
      await crop.open(state.files[cropIndex].blob || (await samplePicture()));
    }
  });
  $('#quick-picker').onchange = async (event) => {
    await attach(event.target.files);
    event.target.value = '';
  };
  document.addEventListener('paste', async (event) => {
    if ($('#crop').open) return;
    const typing = event.target.matches('input, textarea, [contenteditable]');
    const files = [...event.clipboardData.files];
    if (files.length && (!typing || event.target.id === 'quick-editor')) {
      event.preventDefault();
      await attach(files);
    } else if (!typing && event.clipboardData.getData('text/plain')) {
      event.preventDefault();
      await pasteText(event.clipboardData.getData('text/plain'));
    }
  });
  document.addEventListener('dragenter', (event) => {
    if (!event.dataTransfer.types.includes('Files')) return;
    event.preventDefault();
    depth++;
    if (!$('#quick').open && !$('#crop').open)
      beginDrag(
        [...event.dataTransfer.files].length
          ? [...event.dataTransfer.files]
          : Array.from(event.dataTransfer.items, () => ({})),
      );
  });
  document.addEventListener('dragover', (event) => {
    if (!event.dataTransfer.types.includes('Files')) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
    moveDrag(event);
  });
  document.addEventListener('dragleave', (event) => {
    if (dragging && (--depth <= 0 || (!event.relatedTarget && event.clientX <= 0))) endDrag();
  });
  document.addEventListener('drop', async (event) => {
    if (!event.dataTransfer.types.includes('Files')) return;
    event.preventDefault();
    const pin = pinAt(event);
    await release([...event.dataTransfer.files], pin?.dataset.project);
  });
  document.addEventListener('pointermove', (event) => {
    if (simulated) moveDrag(event);
  });
  document.addEventListener(
    'click',
    (event) => {
      if (!simulated) return;
      const pin = event.target.closest('[data-project]');
      if (pin || event.target.closest('.dz11w')) release(filesOver, pin?.dataset.project);
    },
    true,
  );
  document.addEventListener('keydown', (event) => {
    if (dragging && event.key === 'Escape') {
      event.preventDefault();
      endDrag();
    }
  });
}
