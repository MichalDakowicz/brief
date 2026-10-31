import { state, change, listen, emit, html, icon, canLook, announce, boundary } from './desk-state.js';
export function initDeskLook(art, qr) {
  const pane = document.querySelector('#desk-look-pane');
  let keys = false,
    phoneRotated = false,
    holdTimer,
    pillTimer;
  function render() {
    const active = ['screen', 'phone', 'page'].includes(state.view);
    if (state.control !== 'controlling') keys = false;
    pane.hidden = !active;
    document.body.classList.toggle('look-full', state.full);
    if (!active) return;
    if (!canLook() && state.mode !== 'self') {
      pane.innerHTML =
        '<div class="look-unavailable"><p>screen, pages and builds need the same wi-fi as michu-pc.</p><button class="desk-button" data-close>back to desk</button></div>';
      pane.querySelector('[data-close]').onclick = () => change({ view: 'desk', full: false, split: false });
      return;
    }
    if (state.view === 'page') {
      pane.innerHTML = `<header class="look-bar"><span><b>localhost:${state.port || 3000}</b><em>michu-pc:${state.port || 3000} · next dev</em></span><div>${[390, 768, 'fill'].map((size) => `<button class="size-button ${String(state.pageSize || 390) === String(size) ? 'selected' : ''}" data-size="${size}">${size}</button>`).join('')}<button class="icon-button" data-own-page aria-label="Open local page in own tab">${icon('ext', 16)}</button><button class="icon-button" data-close aria-label="Close local page">${icon('x', 16)}</button></div></header><div class="local-page" style="width:${state.pageSize === 'fill' ? 'calc(100% - 32px)' : (state.pageSize || 390) + 'px'}"><b></b><i style="top:90px"></i><i style="top:110px;width:70%"></i><em></em></div>`;
      pane.querySelectorAll('[data-size]').forEach((b) => (b.onclick = () => change({ pageSize: b.dataset.size })));
      pane.querySelector('[data-own-page]').onclick = () =>
        window.open('W801-desk.html?preview=' + encodeURIComponent(state.port), '_blank', 'noopener');
      pane.querySelector('[data-close]').onclick = () => change({ view: 'desk', split: false });
      return;
    }
    const phone = state.view === 'phone',
      control = state.control === 'controlling',
      asking = state.control === 'asking';
    pane.innerHTML = `<header class="look-bar"><span><b>${phone ? 'pixel 8 · on michu-pc' : html(state.pc) + ' · screen'}</b><em class="${control ? 'lime' : asking ? 'amber' : ''}">${control ? (phone ? 'on michu-pc · usb · controlling' : 'controlling · your mouse and keys go to it') : asking ? 'asking michu-pc · it shows on its screen' : 'watching · 8 fps · same wi-fi'}</em></span><div>${control ? `<button class="desk-button" data-hand-back>${icon('hand', 15)}hand back<kbd>hold esc</kbd></button><button class="icon-button" data-keys aria-label="Send keys">${icon('kbd', 17)}</button><button class="icon-button" data-clipboard aria-label="Type clipboard on michu-pc">${icon('clip', 17)}</button>` : asking ? '<span class="asking-label">asking…</span>' : `<button class="desk-button" data-ask-control>ask to control<kbd>c</kbd></button>`}<button class="icon-button" data-full aria-label="${state.full ? 'Leave full window' : 'Full window'}">${icon('ext', 17)}</button><button class="icon-button" data-close aria-label="Close screen">${icon('x', 16)}</button></div></header>${
      phone
        ? `<div class="phone-stage"><div class="test-phone ${control ? 'controlling' : ''} ${phoneRotated ? 'rotated' : ''}" role="img" aria-label="Pixel 8 on michu-pc, local preview" tabindex="0"><span class="phone-camera"></span><div class="phone-block one"></div><div class="phone-block two"></div><span class="phone-line"></span></div><div class="phone-buttons">${[
            ['back', 'v-back'],
            ['home', 'circ'],
            ['recents', 'v-board'],
            ['rotate', 'rotate'],
            ['install', 'dl'],
          ]
            .map(
              ([name, glyph]) =>
                `<button class="icon-button" data-phone-action="${name}" aria-label="${name}">${icon(glyph, 20)}</button>`,
            )
            .join('')}</div></div>`
        : `<div class="screen-picture ${control ? 'controlling' : ''}" role="img" tabindex="0" aria-label="${html(state.pc)}’s screen, live"><div class="screen-art">${art}</div>${control ? '<div class="control-pill">controlling michu-pc · it shows on its screen</div>' : ''}</div>`
    }${asking ? '<div class="screen-asking"><span>allow it on michu-pc · it asks on its own screen</span><button class="desk-button" data-cancel-control>cancel<kbd>esc</kbd></button></div>' : ''}${
      keys
        ? `<div class="screen-keys"><header>send to michu-pc</header>${[
            ['ctrl alt del', 'security'],
            ['win', 'start'],
            ['alt tab', 'switch'],
            ['ctrl w', 'close'],
            ['print', 'screenshot'],
            ['type the clipboard', 'ctrl shift v'],
          ]
            .map(
              ([key, action]) =>
                `<button data-send-key="${key}"><span>${key
                  .split(' ')
                  .map((part) => `<kbd>${part}</kbd>`)
                  .join('')}</span><em>${action}</em></button>`,
            )
            .join(
              '',
            )}<p>in a tab the browser keeps ctrl w, ctrl t, alt tab and the win key. send them from here, or go full window.</p></div>`
        : ''
    }`;
    pane.querySelector('[data-ask-control]')?.addEventListener('click', () => change({ control: 'asking' }));
    pane.querySelector('[data-cancel-control]')?.addEventListener('click', () => change({ control: 'watching' }));
    pane.querySelector('[data-hand-back]')?.addEventListener('click', () => change({ control: 'watching' }));
    pane.querySelector('[data-keys]')?.addEventListener('click', () => {
      keys = !keys;
      render();
    });
    pane
      .querySelector('[data-clipboard]')
      ?.addEventListener('click', () => boundary('type clipboard on michu-pc · simulated'));
    pane
      .querySelectorAll('[data-send-key]')
      .forEach(
        (button) =>
          (button.onclick = () => boundary('send key to michu-pc · simulated', { key: button.dataset.sendKey })),
      );
    pane.querySelector('[data-full]').onclick = () => change({ full: !state.full });
    pane.querySelector('[data-close]').onclick = () => {
      keys = false;
      change({ view: 'desk', split: false, full: false, control: 'watching' });
    };
    pane.querySelectorAll('[data-phone-action]').forEach(
      (button) =>
        (button.onclick = () => {
          if (button.dataset.phoneAction === 'rotate') {
            phoneRotated = !phoneRotated;
            render();
          } else boundary('test phone ' + button.dataset.phoneAction + ' · simulated');
        }),
    );
    const picture = pane.querySelector('.screen-picture,.test-phone');
    picture.onpointerdown = () => {
      picture.focus();
      if (control) announce('pointer sent to michu-pc · simulated');
    };
    picture.onkeydown = (e) => {
      if (control && !['Escape', 'Tab'].includes(e.key)) announce('key sent to michu-pc · simulated');
    };
    picture.onpointermove = () => {
      const pill = pane.querySelector('.control-pill');
      if (!pill) return;
      pill.hidden = false;
      clearTimeout(pillTimer);
      if (state.full) pillTimer = setTimeout(() => (pill.hidden = true), 2000);
    };
  }
  document.addEventListener('desk:build', () => {
    if (state.mode === 'self') {
      boundary('show build file on michu-pc');
      return;
    }
    if (!canLook()) {
      announce('builds need the same wi-fi as michu-pc');
      return;
    }
    emit('build-sheet', { qr });
  });
  document.addEventListener('desk:control-granted', () => {
    if (state.control === 'asking' && canLook()) {
      change({ control: 'controlling' });
      announce('controlling michu-pc · hold Escape to hand back');
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.target.matches('input,textarea') || document.querySelector('dialog[open]')) return;
    if (state.view === 'desk' && e.key === 'w' && canLook()) {
      e.preventDefault();
      change({ view: 'screen', control: 'watching' });
      return;
    }
    if (!['screen', 'phone'].includes(state.view)) return;
    if (e.key.toLowerCase() === 'c' && state.control === 'watching') {
      e.preventDefault();
      change({ control: 'asking' });
    }
    if (e.key.toLowerCase() === 'f') {
      e.preventDefault();
      change({ full: !state.full });
    }
    if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'v') {
      e.preventDefault();
      boundary('type clipboard on michu-pc · simulated');
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      if (state.control === 'asking') {
        change({ control: 'watching' });
        return;
      }
      if (state.control === 'controlling' || state.full) {
        if (!holdTimer)
          holdTimer = setTimeout(() => {
            holdTimer = null;
            change({ control: 'watching', full: false });
            announce('control handed back');
          }, 650);
      } else change({ view: 'desk', split: false });
    }
  });
  document.addEventListener('keyup', (e) => {
    if (e.key === 'Escape') {
      clearTimeout(holdTimer);
      holdTimer = null;
    }
  });
  listen(render);
  render();
  return { render };
}
