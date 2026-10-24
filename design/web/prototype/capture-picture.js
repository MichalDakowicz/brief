import { change, announce } from './capture-state.js';
export function initCrop() {
  const dialog = document.querySelector('#crop');
  const image = document.querySelector('#crop-image');
  const wrap = document.querySelector('#image-wrap');
  const frame = document.querySelector('#crop-frame');
  let originalUrl,
    source,
    rotation = 0,
    ratio = 0,
    box = { x: 0.1, y: 0.1, w: 0.8, h: 0.8 };
  function paint() {
    Object.assign(frame.style, {
      left: box.x * 100 + '%',
      top: box.y * 100 + '%',
      width: box.w * 100 + '%',
      height: box.h * 100 + '%',
    });
    frame.setAttribute(
      'aria-valuetext',
      `${Math.round(box.w * 100)} by ${Math.round(box.h * 100)} percent`,
    );
  }
  function constrain() {
    box.w = Math.min(1, Math.max(0.08, box.w));
    box.h = Math.min(1, Math.max(0.08, box.h));
    box.x = Math.max(0, Math.min(1 - box.w, box.x));
    box.y = Math.max(0, Math.min(1 - box.h, box.y));
    paint();
  }
  function setRatio(value) {
    ratio = value;
    if (ratio) {
      const normalized = ratio / (image.naturalWidth / image.naturalHeight);
      box.w = Math.min(0.8, 0.8 * normalized);
      box.h = box.w / normalized;
      box.x = (1 - box.w) / 2;
      box.y = (1 - box.h) / 2;
    }
    constrain();
  }
  function accept(crop) {
    if (!crop) {
      change({ picture: originalUrl });
      dialog.close();
      document.querySelector('#editor').focus();
      return;
    }
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const region = crop ? box : { x: 0, y: 0, w: 1, h: 1 };
    const width = image.naturalWidth * region.w,
      height = image.naturalHeight * region.h,
      scale = Math.min(1, 1024 / Math.max(width, height));
    const rotated = rotation % 180 !== 0;
    canvas.width = (rotated ? height : width) * scale;
    canvas.height = (rotated ? width : height) * scale;
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate((rotation * Math.PI) / 180);
    ctx.drawImage(
      image,
      image.naturalWidth * region.x,
      image.naturalHeight * region.y,
      width,
      height,
      (-width * scale) / 2,
      (-height * scale) / 2,
      width * scale,
      height * scale,
    );
    change({ picture: canvas.toDataURL('image/jpeg', 0.85) });
    dialog.close();
    document.querySelector('#editor').focus();
    announce('picture added');
  }
  async function open(file) {
    if (!file?.type.startsWith('image/')) return;
    source = file;
    rotation = 0;
    ratio = 0;
    const reader = new FileReader();
    reader.onload = () => {
      image.onload = () => {
        document.querySelector('#picture-meta').textContent =
          `${source.name || 'pasted picture'} · ${image.naturalWidth} × ${image.naturalHeight}`;
        wrap.style.width = Math.min(544, (300 * image.naturalWidth) / image.naturalHeight) + 'px';
        box = { x: 0.1, y: 0.1, w: 0.8, h: 0.8 };
        paint();
        document
          .querySelectorAll('[data-ratio]')
          .forEach((button) =>
            button.setAttribute('aria-pressed', String(button.dataset.ratio === '0')),
          );
        dialog.showModal();
        document.querySelector('#crop-use').focus();
      };
      originalUrl = reader.result;
      image.style.transform = 'none';
      image.src = reader.result;
    };
    reader.readAsDataURL(file);
  }
  dialog.querySelectorAll('[data-ratio]').forEach((button) =>
    button.addEventListener('click', () => {
      setRatio(Number(button.dataset.ratio));
      dialog
        .querySelectorAll('[data-ratio]')
        .forEach((candidate) =>
          candidate.setAttribute('aria-pressed', String(candidate === button)),
        );
    }),
  );
  document.querySelector('#rotate-picture').addEventListener('click', () => {
    const canvas = document.createElement('canvas');
    canvas.width = image.naturalHeight;
    canvas.height = image.naturalWidth;
    const context = canvas.getContext('2d');
    context.translate(canvas.width / 2, canvas.height / 2);
    context.rotate(Math.PI / 2);
    context.drawImage(image, -image.naturalWidth / 2, -image.naturalHeight / 2);
    image.onload = () => {
      wrap.style.width = Math.min(544, (300 * image.naturalWidth) / image.naturalHeight) + 'px';
      box = { x: 0.1, y: 0.1, w: 0.8, h: 0.8 };
      setRatio(ratio);
    };
    image.src = canvas.toDataURL('image/png');
  });
  document.querySelector('#crop-use').addEventListener('click', () => accept(true));
  document.querySelector('#crop-skip').addEventListener('click', () => accept(false));
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    accept(false);
  });
  dialog.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      accept(true);
    }
  });
  frame.addEventListener('keydown', (event) => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return;
    event.preventDefault();
    const step = event.shiftKey ? 0.02 : 0.005;
    box.x += event.key === 'ArrowLeft' ? -step : event.key === 'ArrowRight' ? step : 0;
    box.y += event.key === 'ArrowUp' ? -step : event.key === 'ArrowDown' ? step : 0;
    constrain();
  });
  frame.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    frame.setPointerCapture(event.pointerId);
    frame.focus();
    const original = { ...box },
      startX = event.clientX,
      startY = event.clientY,
      rect = wrap.getBoundingClientRect(),
      corner = event.target.dataset.corner;
    const move = (current) => {
      const dx = (current.clientX - startX) / rect.width,
        dy = (current.clientY - startY) / rect.height;
      if (!corner) {
        box.x = original.x + dx;
        box.y = original.y + dy;
      } else {
        const left = corner.includes('w'),
          top = corner.includes('n');
        box.w = original.w + (left ? -dx : dx);
        box.h = original.h + (top ? -dy : dy);
        if (ratio || current.shiftKey)
          box.h =
            box.w /
            (ratio ? ratio / (image.naturalWidth / image.naturalHeight) : original.w / original.h);
        box.x = left ? original.x + original.w - box.w : original.x;
        box.y = top ? original.y + original.h - box.h : original.y;
      }
      constrain();
    };
    const end = () => {
      frame.removeEventListener('pointermove', move);
      frame.removeEventListener('pointerup', end);
      frame.removeEventListener('pointercancel', end);
    };
    frame.addEventListener('pointermove', move);
    frame.addEventListener('pointerup', end);
    frame.addEventListener('pointercancel', end);
  });
  return { open };
}
