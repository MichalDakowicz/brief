export function initColour(onPick) {
  const picker = document.querySelector('#colour-picker'),
    field = document.querySelector('#colour-field'),
    hue = document.querySelector('#colour-hue'),
    hex = document.querySelector('#colour-hex');
  let h = 300,
    s = 0.7,
    v = 0.9;
  function rgb() {
    const f = (n) => {
      const k = (n + h / 60) % 6;
      return v - v * s * Math.max(0, Math.min(k, 4 - k, 1));
    };
    return (
      '#' +
      [f(5), f(3), f(1)]
        .map((value) =>
          Math.round(value * 255)
            .toString(16)
            .padStart(2, '0'),
        )
        .join('')
        .toUpperCase()
    );
  }
  function paint() {
    const value = rgb();
    field.style.setProperty('--hue', `hsl(${h} 100% 50%)`);
    field.querySelector('i').style.left = s * 100 + '%';
    field.querySelector('i').style.top = (1 - v) * 100 + '%';
    hex.value = value;
    document.querySelector('#colour-preview').style.background = value;
    onPick(value);
  }
  hue.addEventListener('input', () => {
    h = Number(hue.value);
    paint();
  });
  field.addEventListener('pointerdown', (event) => {
    field.setPointerCapture(event.pointerId);
    const rect = field.getBoundingClientRect();
    const move = (current) => {
      s = Math.max(0, Math.min(1, (current.clientX - rect.left) / rect.width));
      v = 1 - Math.max(0, Math.min(1, (current.clientY - rect.top) / rect.height));
      paint();
    };
    const end = () => {
      field.removeEventListener('pointermove', move);
      field.removeEventListener('pointerup', end);
    };
    move(event);
    field.addEventListener('pointermove', move);
    field.addEventListener('pointerup', end);
  });
  field.addEventListener('keydown', (event) => {
    if (!event.key.startsWith('Arrow')) return;
    event.preventDefault();
    s = Math.max(
      0,
      Math.min(1, s + (event.key === 'ArrowRight' ? 0.01 : event.key === 'ArrowLeft' ? -0.01 : 0)),
    );
    v = Math.max(
      0,
      Math.min(1, v + (event.key === 'ArrowUp' ? 0.01 : event.key === 'ArrowDown' ? -0.01 : 0)),
    );
    paint();
  });
  hex.addEventListener('input', () => {
    const valid = /^#[0-9a-f]{6}$/i.test(hex.value);
    hex.setAttribute('aria-invalid', String(!valid));
    if (valid) {
      document.querySelector('#colour-preview').style.background = hex.value;
      onPick(hex.value.toUpperCase());
    }
  });
  picker.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      picker.hidden = true;
      document.querySelector('#custom-colour').focus();
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      picker.hidden = true;
    }
  });
  return {
    open(anchor) {
      const rect = anchor.getBoundingClientRect(),
        dialog = document.querySelector('#project-dialog').getBoundingClientRect();
      picker.hidden = !picker.hidden;
      picker.style.left = Math.min(rect.left - dialog.left, dialog.width - 270) + 'px';
      picker.style.top = rect.bottom - dialog.top + 8 + 'px';
      hex.focus();
    },
    close() {
      picker.hidden = true;
    },
  };
}
