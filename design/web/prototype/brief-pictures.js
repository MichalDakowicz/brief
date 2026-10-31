import { state, update, subscribe, html, toast, announce, fullMotion } from './brief-state.js';
import { initPictureCrop } from './picture-crop.js';
const colors = [
  ['#2B3A55', '#1E2A3A', '#3B2F55'],
  ['#1F3B2C', '#2C3E1E', '#203040'],
  ['#4A3420', '#3A2A1E', '#2E2438'],
];
function fixture(index) {
  const stops = colors[index];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="230"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="${stops[0]}"/><stop offset=".5" stop-color="${stops[1]}"/><stop offset="1" stop-color="${stops[2]}"/></linearGradient><pattern id="p" width="22" height="22" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="22" fill="white" opacity=".03"/></pattern></defs><rect width="600" height="230" fill="url(#g)"/><rect width="600" height="230" fill="url(#p)"/></svg>`;
  return {
    url: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg),
    name: 'login-before.png',
    caption: 'the login screen, before',
  };
}
export function initBriefPictures() {
  const cover = document.querySelector('#brief-cover'),
    gallery = document.querySelector('#brief-gallery');
  const input = document.querySelector('#brief-picture-file'),
    full = document.querySelector('#brief-full');
  let index = 0,
    cropIndex = 0,
    cropReturn,
    dragDepth = 0,
    highlighted = false;
  const crop = initPictureCrop({
    onAccept: (url, cropped) => {
      if (!cropped) return;
      const before = [...state.pictures];
      update({
        pictures: state.pictures.map((picture, i) =>
          i === cropIndex ? { ...picture, url } : picture,
        ),
      });
      toast('picture cropped', () => update({ pictures: before }));
    },
    onClose: () => (cropReturn?.isConnected ? cropReturn : cover.querySelector('button'))?.focus(),
    announce,
  });
  function render() {
    index = Math.max(0, Math.min(index, state.pictures.length - 1));
    cover.hidden = !state.pictures.length;
    const width = state.pictures.length > 1 ? 556 : 600;
    gallery.innerHTML = state.pictures
      .map(
        (picture, i) =>
          `<button class="cover-picture" style="width:${width}px" data-full="${i}" tabindex="${i === index ? 0 : -1}" aria-label="Open picture ${i + 1} in full view"><img src="${html(picture.url)}" alt="${html(picture.caption || picture.name)}" /></button>`,
      )
      .join('');
    gallery.style.transform = `translateX(-${index * (Math.min(width, cover.clientWidth || width) + 8)}px)`;
    document.querySelector('#cover-count').textContent = `${index + 1} / ${state.pictures.length}`;
    document.querySelector('#cover-dots').innerHTML = state.pictures
      .map(
        (_, i) =>
          `<button aria-label="Picture ${i + 1}" aria-current="${index === i}" data-picture-index="${i}"></button>`,
      )
      .join('');
    cover.querySelector('[data-picture-prev]').disabled = index === 0;
    cover.querySelector('[data-picture-next]').disabled = index >= state.pictures.length - 1;
    document.querySelector('#picture-note-previews').innerHTML = state.pictureNotes
      .map((picture) => `<img src="${html(picture.url)}" alt="${html(picture.name)}" />`)
      .join('');
    if (full.open) paintFull();
  }
  function paintFull() {
    const focusedThumbnail =
      document.activeElement.closest('#full-thumbnails button')?.dataset.pictureIndex;
    const picture = state.pictures[index];
    if (!picture) {
      full.close();
      return;
    }
    full.querySelector('img').src = picture.url;
    full.querySelector('img').alt = picture.caption || picture.name;
    full.querySelector('#full-count').textContent = `${index + 1} / ${state.pictures.length} · ← →`;
    full.querySelector('#full-caption').textContent = picture.caption || picture.name;
    full.querySelector('#full-thumbnails').innerHTML = state.pictures
      .map(
        (item, i) =>
          `<button data-picture-index="${i}" aria-label="Picture ${i + 1}" aria-current="${index === i}"><img src="${html(item.url)}" alt="" /></button>`,
      )
      .join('');
    full.querySelector('[data-picture-prev]').disabled = index === 0;
    full.querySelector('[data-picture-next]').disabled = index >= state.pictures.length - 1;
    if (focusedThumbnail !== undefined)
      full.querySelector(`[data-picture-index="${focusedThumbnail}"]`)?.focus();
  }
  function step(amount) {
    index = Math.max(0, Math.min(index + amount, state.pictures.length - 1));
    render();
  }
  function show(i = index) {
    if (!state.pictures.length) return;
    index = i;
    const from = cover.querySelector(`[data-full="${index}"]`).getBoundingClientRect();
    paintFull();
    full.showModal();
    full.querySelector('[data-close-full]').focus();
    const image = full.querySelector('.full-image'),
      to = image.getBoundingClientRect();
    image.style.transformOrigin = 'top left';
    if (fullMotion())
      full.querySelector('.full-image').animate(
        [
          {
            opacity: 0.4,
            transform: `translate(${from.x - to.x}px, ${from.y - to.y}px) scale(${from.width / to.width}, ${from.height / to.height})`,
          },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 200, easing: 'ease-out' },
      );
  }
  function closeFull() {
    full.close();
    cover.querySelector(`[data-full="${index}"]`)?.focus();
  }
  async function cropCurrent() {
    cropIndex = index;
    cropReturn = document.activeElement;
    const picture = state.pictures[index];
    const blob = await (await fetch(picture.url)).blob();
    crop.open(new File([blob], picture.name, { type: blob.type }));
  }
  async function png() {
    const image = new Image();
    image.src = state.pictures[index].url;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    canvas.getContext('2d').drawImage(image, 0, 0);
    return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  }
  async function pictureAction(action) {
    const before = [...state.pictures];
    if (action === 'crop') return cropCurrent();
    if (action === 'first') {
      const picture = state.pictures[index];
      index = 0;
      update({ pictures: [picture, ...before.filter((item) => item !== picture)] });
      toast('picture made first', () => update({ pictures: before }));
    }
    if (action === 'remove') {
      update({ pictures: before.filter((_, i) => i !== index) });
      toast('picture removed', () => update({ pictures: before }));
    }
    if (action === 'save') {
      const url = URL.createObjectURL(await png()),
        link = document.createElement('a');
      link.href = url;
      link.download = state.pictures[index].name.replace(/\.[^.]+$/, '') + '.png';
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
    if (action === 'copy') {
      try {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': png() })]);
        toast('picture copied');
      } catch {
        announce('picture clipboard unavailable');
      }
    }
  }
  for (const root of [cover, full])
    root.onclick = (event) => {
      const button = event.target.closest('button');
      if (!button) return;
      if (button.hasAttribute('data-full')) show(Number(button.dataset.full));
      if (button.hasAttribute('data-picture-index')) {
        index = Number(button.dataset.pictureIndex);
        render();
      }
      if (button.hasAttribute('data-picture-prev')) step(-1);
      if (button.hasAttribute('data-picture-next')) step(1);
      if (button.hasAttribute('data-picture-action'))
        void pictureAction(button.dataset.pictureAction);
      if (button.hasAttribute('data-close-full')) closeFull();
    };
  full.oncancel = (event) => {
    event.preventDefault();
    closeFull();
  };
  full.onkeydown = (event) => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      step(event.key === 'ArrowLeft' ? -1 : 1);
    }
    event.stopPropagation();
  };
  async function add(files, notes = false) {
    const before = { pictures: [...state.pictures], pictureNotes: [...state.pictureNotes] };
    const pictures = [];
    for (const file of files)
      if (file.type.startsWith('image/')) {
        const url = await new Promise((resolve) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.readAsDataURL(file);
        });
        pictures.push({ url, name: file.name || 'pasted picture' });
      }
    if (!pictures.length) return;
    if (!notes) index = state.pictures.length;
    highlighted = !notes;
    update(
      notes
        ? { pictureNotes: [...state.pictureNotes, ...pictures] }
        : { pictures: [...state.pictures, ...pictures] },
    );
    cover.classList.toggle('picture-added', highlighted);
    setTimeout(() => {
      highlighted = false;
      cover.classList.remove('picture-added');
    }, 1200);
    toast(notes ? 'picture added to your lines' : 'picture added to the cover', () =>
      update(before),
    );
  }
  input.onchange = () => {
    void add([...input.files]);
    input.value = '';
  };
  document.querySelector('#brief-sim-pictures').onchange = (event) => {
    index = 0;
    update({ pictures: Array.from({ length: Number(event.target.value) }, (_, i) => fixture(i)) });
  };
  const workspace = document.querySelector('.brief-workspace');
  workspace.addEventListener('dragenter', (event) => {
    if ([...event.dataTransfer.types].includes('Files')) {
      event.preventDefault();
      dragDepth++;
      workspace.classList.add('drag-picture');
    }
  });
  workspace.addEventListener('dragover', (event) => {
    if (![...event.dataTransfer.types].includes('Files')) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
    workspace.classList.toggle('drop-note', !!event.target.closest('#brief-lines'));
  });
  workspace.addEventListener('dragleave', () => {
    if (--dragDepth <= 0) workspace.classList.remove('drag-picture', 'drop-note');
  });
  workspace.addEventListener('drop', (event) => {
    event.preventDefault();
    dragDepth = 0;
    workspace.classList.remove('drag-picture', 'drop-note');
    void add([...event.dataTransfer.files], !!event.target.closest('#brief-lines'));
  });
  document.addEventListener('paste', (event) => {
    if (
      event.target.closest('input,textarea,[contenteditable]') ||
      document.querySelector('dialog[open]')
    )
      return;
    const files = [...event.clipboardData.items]
      .filter((item) => item.kind === 'file')
      .map((item) => item.getAsFile())
      .filter(Boolean);
    if (files.length) {
      event.preventDefault();
      void add(files);
    }
  });
  document.addEventListener('keydown', (event) => {
    if (
      event.target.closest('input,textarea,select,[contenteditable]') ||
      document.querySelector('dialog[open]') ||
      !document.querySelector('#brief-popover').hidden ||
      !state.pictures.length
    )
      return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      step(event.key === 'ArrowLeft' ? -1 : 1);
    }
    if (event.key === 'Enter' && !event.target.closest('button')) {
      event.preventDefault();
      show();
    }
  });
  new ResizeObserver(render).observe(cover);
  subscribe(render);
  render();
  return { pick: () => input.click() };
}
