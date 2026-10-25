export function initUpload(onPick) {
  const input = document.querySelector('#project-file'),
    crop = document.querySelector('#project-crop'),
    image = document.querySelector('#project-crop-image'),
    frame = document.querySelector('#project-crop-frame');
  let box = { x: 0, y: 0, size: 100 },
    url;
  const paint = () =>
    Object.assign(frame.style, {
      left: box.x + 'px',
      top: box.y + 'px',
      width: box.size + 'px',
      height: box.size + 'px',
    });
  function read(file) {
    if (!file || !['image/svg+xml', 'image/png', 'image/jpeg', 'image/webp'].includes(file.type))
      return;
    const reader = new FileReader();
    if (file.type === 'image/svg+xml') {
      reader.onload = () => {
        const parsed = new DOMParser().parseFromString(reader.result, 'image/svg+xml'),
          source = parsed.documentElement;
        if (source.tagName !== 'svg') return;
        const allowed = new Set([
            'svg',
            'g',
            'path',
            'circle',
            'rect',
            'ellipse',
            'line',
            'polyline',
            'polygon',
          ]),
          attrs = new Set([
            'viewBox',
            'd',
            'cx',
            'cy',
            'r',
            'rx',
            'ry',
            'x',
            'y',
            'x1',
            'x2',
            'y1',
            'y2',
            'width',
            'height',
            'points',
            'transform',
            'fill-rule',
            'clip-rule',
            'stroke-width',
            'stroke-linecap',
            'stroke-linejoin',
            'fill',
            'stroke',
          ]);
        for (const node of [source, ...source.querySelectorAll('*')]) {
          if (!allowed.has(node.tagName)) {
            node.remove();
            continue;
          }
          for (const attr of [...node.attributes])
            if (!attrs.has(attr.name)) node.removeAttribute(attr.name);
          for (const attr of ['fill', 'stroke'])
            if (node.hasAttribute(attr) && node.getAttribute(attr) !== 'none')
              node.setAttribute(attr, 'currentColor');
        }
        source.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
        const svg =
          'data:image/svg+xml;base64,' +
          btoa(unescape(encodeURIComponent(new XMLSerializer().serializeToString(source))));
        onPick({ svg, picture: null, uploadName: file.name });
      };
      reader.readAsText(file);
      return;
    }
    reader.onload = () => {
      url = reader.result;
      image.onload = () => {
        crop.showModal();
        const width = image.clientWidth,
          height = image.clientHeight,
          size = Math.min(width, height) * 0.8;
        box = { x: (width - size) / 2, y: (height - size) / 2, size };
        paint();
        document.querySelector('#use-project-picture').focus();
      };
      image.src = url;
    };
    reader.readAsDataURL(file);
  }
  document.querySelector('#use-project-picture').addEventListener('click', () => {
    const scale = image.naturalWidth / image.clientWidth,
      canvas = document.createElement('canvas');
    canvas.width = canvas.height = Math.min(1024, box.size * scale);
    canvas
      .getContext('2d')
      .drawImage(
        image,
        box.x * scale,
        box.y * scale,
        box.size * scale,
        box.size * scale,
        0,
        0,
        canvas.width,
        canvas.height,
      );
    onPick({ picture: canvas.toDataURL('image/jpeg', 0.9), svg: null, uploadName: null });
    crop.close();
    document.querySelector('#upload-project-icon').focus();
  });
  document.querySelector('#skip-project-picture').addEventListener('click', () => {
    crop.close();
    document.querySelector('#upload-project-icon').focus();
  });
  frame.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    frame.setPointerCapture(event.pointerId);
    const start = { ...box, x0: event.clientX, y0: event.clientY },
      resize = event.target.dataset.resize;
    const move = (current) => {
      const dx = current.clientX - start.x0,
        dy = current.clientY - start.y0;
      if (resize)
        box.size = Math.max(
          40,
          Math.min(
            image.clientWidth - box.x,
            image.clientHeight - box.y,
            start.size + Math.max(dx, dy),
          ),
        );
      else {
        box.x = Math.max(0, Math.min(image.clientWidth - box.size, start.x + dx));
        box.y = Math.max(0, Math.min(image.clientHeight - box.size, start.y + dy));
      }
      paint();
    };
    const end = () => {
      frame.removeEventListener('pointermove', move);
      frame.removeEventListener('pointerup', end);
    };
    frame.addEventListener('pointermove', move);
    frame.addEventListener('pointerup', end);
  });
  frame.addEventListener('keydown', (event) => {
    if (!event.key.startsWith('Arrow')) return;
    event.preventDefault();
    box.x = Math.max(
      0,
      Math.min(
        image.clientWidth - box.size,
        box.x + (event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : 0),
      ),
    );
    box.y = Math.max(
      0,
      Math.min(
        image.clientHeight - box.size,
        box.y + (event.key === 'ArrowUp' ? -1 : event.key === 'ArrowDown' ? 1 : 0),
      ),
    );
    paint();
  });
  input.addEventListener('change', (event) => {
    read(event.target.files[0]);
    input.value = '';
  });
  const dialog = document.querySelector('#project-dialog');
  dialog.addEventListener('dragover', (event) => {
    if (event.dataTransfer.types.includes('Files')) {
      event.preventDefault();
      dialog.classList.add('file-target');
    }
  });
  dialog.addEventListener('dragleave', () => dialog.classList.remove('file-target'));
  dialog.addEventListener('drop', (event) => {
    if (!event.dataTransfer.types.includes('Files')) return;
    event.preventDefault();
    dialog.classList.remove('file-target');
    read(event.dataTransfer.files[0]);
  });
  return () => input.click();
}
