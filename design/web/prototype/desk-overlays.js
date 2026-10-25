import { html, icon, fullMotion } from './desk-state.js';
export function initDeskOverlays() {
  const pop = document.querySelector('#desk-popover'),
    dialog = document.querySelector('#desk-dialog');
  let returnTo;
  function close() {
    pop.hidden = true;
    pop.classList.remove('arguments-popover');
  }
  function menu(anchor, heading, items) {
    const rect = anchor.getBoundingClientRect();
    pop.style.left = Math.max(78, Math.min(innerWidth - 330, rect.left)) + 'px';
    pop.style.top = Math.max(45, Math.min(innerHeight - 360, rect.bottom + 6)) + 'px';
    pop.hidden = false;
    pop.innerHTML = `<header>${heading}</header>${items.map(([text, fn, glyph], i) => `<button data-option="${i}" role="menuitem">${icon(glyph || 'chev', 15)}${html(text)}</button>`).join('')}`;
    pop.querySelectorAll('button').forEach(
      (button, i) =>
        (button.onclick = () => {
          close();
          items[i][1]();
        }),
    );
    pop.querySelector('button')?.focus();
    pop.onkeydown = (e) => {
      const buttons = [...pop.querySelectorAll('button')],
        i = buttons.indexOf(document.activeElement);
      if (e.key === 'Escape') {
        e.preventDefault();
        close();
        anchor.focus();
      }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        buttons[(i + (e.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length]?.focus();
      }
    };
    if (fullMotion())
      pop.animate(
        [
          { opacity: 0, transform: 'translateY(6px)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 140, easing: 'ease-out' },
      );
  }
  function modal(title, body, confirm, onConfirm, { input, keep = 'keep it', tone = 'primary' } = {}) {
    returnTo = document.activeElement;
    dialog.setAttribute('aria-label', title);
    dialog.innerHTML = `<h2>${title}</h2><div class="dialog-body">${body}</div>${input ? `<input id="desk-dialog-input" aria-label="${html(input.label)}" value="${html(input.value || '')}" placeholder="${html(input.placeholder || '')}">` : ''}<footer><button data-cancel>${keep}<kbd>esc</kbd></button>${confirm ? `<button class="${tone}" data-confirm>${confirm}<kbd>enter</kbd></button>` : ''}</footer>`;
    function dismiss() {
      dialog.close();
      if (returnTo?.isConnected) returnTo.focus();
    }
    dialog.showModal();
    dialog.querySelector('[data-cancel]').onclick = dismiss;
    dialog.querySelector('[data-confirm]')?.addEventListener('click', () => {
      if (onConfirm(dialog.querySelector('input')?.value) !== false) dismiss();
    });
    dialog.oncancel = (e) => {
      e.preventDefault();
      dismiss();
    };
    dialog.onkeydown = (e) => {
      e.stopPropagation();
      if (e.key === 'Enter' && confirm) {
        e.preventDefault();
        dialog.querySelector('[data-confirm]').click();
      }
    };
    (dialog.querySelector('input') || dialog.querySelector('[data-cancel]')).focus();
  }
  document.addEventListener('pointerdown', (e) => {
    if (
      !pop.contains(e.target) &&
      !e.target.closest('[data-menu],#desk-switch,#desk-pc-menu,[data-command],[data-job]')
    )
      close();
  });
  function argumentsForm(anchor, heading, command, onRun) {
    const rect = anchor.getBoundingClientRect();
    pop.style.left = Math.max(78, Math.min(innerWidth - 330, rect.left)) + 'px';
    pop.style.top = Math.min(innerHeight - 260, rect.bottom + 6) + 'px';
    pop.hidden = false;
    pop.classList.add('arguments-popover');
    pop.innerHTML = `<header>${heading}</header><form class="argument-line"><span>${html(command)}</span><input aria-label="Command arguments" value="auth"><button type="submit" class="desk-button primary">run <kbd>enter</kbd></button></form><div class="recent-args"><button data-arg="auth.spec.ts">auth.spec.ts<em>yesterday</em></button><button data-arg="--coverage">--coverage<em>3d</em></button></div><p class="desk-note">↑ ↓ the last ones · esc closes</p>`;
    const field = pop.querySelector('input');
    let selected = -1;
    const recent = ['auth.spec.ts', '--coverage'];
    pop.querySelector('form').onsubmit = (e) => {
      e.preventDefault();
      const value = field.value;
      close();
      pop.classList.remove('arguments-popover');
      onRun(value);
    };
    pop.querySelectorAll('[data-arg]').forEach(
      (button) =>
        (button.onclick = () => {
          field.value = button.dataset.arg;
          field.focus();
        }),
    );
    pop.onkeydown = (e) => {
      if (['ArrowUp', 'ArrowDown'].includes(e.key)) {
        e.preventDefault();
        selected = (selected + (e.key === 'ArrowDown' ? 1 : -1) + recent.length) % recent.length;
        field.value = recent[selected];
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        close();
        anchor.focus();
      }
    };
    field.focus();
    field.setSelectionRange(field.value.length, field.value.length);
  }
  return { menu, modal, close, argumentsForm };
}
