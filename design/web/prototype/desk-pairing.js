import { state, folders, change, listen, emit, html, icon, announce, boundary, fullMotion } from './desk-state.js';
export function initDeskPairing(ui) {
  const hero = document.querySelector('#desk-pairing');
  let code = '',
    phase = 'empty',
    pcName = state.pc,
    expired = false;
  function render() {
    const action = document.querySelector('[data-chats-boundary="new chat · W702"]');
    action.setAttribute('aria-label', state.paired ? 'New chat' : 'Pair with PC');
    action.innerHTML = icon(state.paired ? 'newchat' : 'pair', 18);
    const deskAction = document.querySelector('[data-chats-boundary="desk · W801"]');
    deskAction.setAttribute('aria-label', state.paired ? 'Desk' : 'Pair PC from desk');
    deskAction.innerHTML = icon(state.paired ? 'desk' : 'pair', 20);
    hero.hidden = state.paired;
    if (state.paired) return;
    if (phase === 'paired') {
      hero.innerHTML = `<div class="pair-tile success">${icon('check', 34)}</div><h1>michu-pc is paired</h1><p>with your account, so your phone and the desktop app have it too.</p><p>it found claude, codex and antigravity, and the folders claude may use.</p><button class="pair-open">open the desk <kbd>enter</kbd></button><em>windows 11 · same wi-fi · 3 folders trusted</em>`;
      hero.querySelector('button').onclick = () => {
        phase = 'empty';
        change({ paired: true, pc: 'michu-pc', mode: 'online' });
      };
      hero.querySelector('button').focus();
      return;
    }
    const title = phase === 'expired' ? 'this code has expired' : 'pair with your pc';
    hero.innerHTML = `<div class="pair-tile">${icon('pair', 34)}</div><h1>${title}</h1><p>${phase === 'expired' ? 'codes last five minutes and work once. show a new one on the pc: its tray › this pc › pair.' : 'open brief on the pc, choose this pc in its tray, then pair. type the six characters it shows.'}</p><div class="pair-code-wrap ${phase === 'wrong' || phase === 'expired' ? 'invalid' : ''}"><div class="pair-boxes" aria-hidden="true">${Array.from({ length: 6 }, (_, i) => (i === 3 ? '<i>–</i>' : '') + `<span class="${code.length === i ? 'current' : ''}">${code[i] || ''}</span>`).join('')}</div><input id="pair-code" aria-label="Six-character pairing code" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="9" value="${html(code)}"></div><em class="${phase === 'wrong' || phase === 'expired' ? 'rose' : ''}">${phase === 'expired' ? 'expired 1m ago · esc clears it' : phase === 'wrong' ? 'wrong · esc clears it' : code ? 'valid for 4:12 · it pairs as the last one goes in' : 'ctrl v pastes all six'}</em><button class="get-desktop">no brief on the pc yet? get it for windows, mac or linux ${icon('chev', 12)}</button>`;
    const field = hero.querySelector('input');
    field.oninput = () => {
      code = field.value
        .replace(/[^a-z0-9]/gi, '')
        .toUpperCase()
        .slice(0, 6);
      if (code.length === 6) {
        phase = expired ? 'expired' : code === 'K74Q2X' ? 'paired' : 'wrong';
      } else phase = 'typing';
      render();
    };
    field.onkeydown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        code = '';
        phase = 'empty';
        expired = false;
        render();
      }
    };
    hero.querySelector('.get-desktop').onclick = () => boundary('get brief desktop · windows mac linux');
    if (phase === 'wrong' && fullMotion())
      hero
        .querySelector('.pair-code-wrap')
        .animate(
          [
            { transform: 'translateX(0)' },
            { transform: 'translateX(-6px)' },
            { transform: 'translateX(6px)' },
            { transform: 'translateX(-6px)' },
            { transform: 'translateX(6px)' },
            { transform: 'translateX(0)' },
          ],
          { duration: 280 },
        );
    field.focus();
    field.setSelectionRange(code.length, code.length);
  }
  document.addEventListener('desk:switch-pc', ({ detail: { anchor } }) =>
    ui.menu(anchor, 'your pcs', [
      ['michu-pc · online', () => change({ pc: 'michu-pc', mode: 'online' }), 'desk'],
      ['studio-mac · offline · 2d', () => change({ pc: 'studio-mac', mode: 'offline' }), 'desk'],
      [
        'pair another pc',
        () => {
          phase = 'empty';
          code = '';
          change({ paired: false, view: 'desk', split: false, full: false, control: 'watching' });
        },
        'plus',
      ],
    ]),
  );
  function rename() {
    const button = document.querySelector('#desk-switch');
    if (!button) return;
    const old = state.pc;
    button.hidden = true;
    const field = document.createElement('input');
    field.className = 'pc-rename';
    field.setAttribute('aria-label', 'PC name, Enter saves, Escape keeps it');
    field.value = old;
    button.after(field);
    field.focus();
    field.select();
    field.onkeydown = (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        if (field.value.trim()) change({ pc: field.value.trim() });
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        field.remove();
        button.hidden = false;
        button.focus();
      }
    };
  }
  document.addEventListener('desk:pc-menu', ({ detail: { anchor } }) =>
    ui.menu(anchor, `${state.pc} · windows 11 · paired oct 12, from your phone`, [
      ['rename · f2', rename, 'pencil'],
      ['agents · claude · codex · antigravity', () => boundary('PC agents · W902'), 'bot'],
      ['folders · 3 trusted', () => document.querySelector('#desk-trust').focus(), 'fopen'],
      [
        'default access · full',
        () =>
          ui.menu(
            anchor,
            'default access',
            ['ask', 'edit', 'full'].map((value) => [
              value,
              () => announce('default access ' + value + ' · prototype'),
              'shield',
            ]),
          ),
        'shield',
      ],
      [
        'forget this pc',
        () =>
          ui.modal(
            `forget ${html(state.pc)}?`,
            'it leaves your account, on the phone, the web and the desktop app. its chats stay saved and readable. to send to it again, pair with its code.',
            'forget',
            () => {
              phase = 'empty';
              code = '';
              change({ paired: false, view: 'desk', split: false, full: false, control: 'watching' });
            },
            { tone: 'danger' },
          ),
        'bin',
      ],
    ]),
  );
  document.addEventListener('desk:trust-folder', () =>
    ui.modal(
      'trust another folder',
      'michu-pc asks you to confirm on its screen; nothing changes until you do.',
      'ask michu-pc',
      (value) => {
        if (!value?.trim()) return false;
        announce('folder trust requested on michu-pc · prototype');
      },
      { input: { label: 'Folder path on michu-pc', value: '~/Downloads/scratch' } },
    ),
  );
  document.addEventListener('desk:pair-mode', ({ detail: { mode } }) => {
    state.paired = false;
    code = mode === 'expired' ? 'K74Q2X' : '';
    phase = mode === 'expired' ? 'expired' : 'empty';
    expired = mode === 'expired';
    change({ view: 'desk', split: false, full: false, control: 'watching' });
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'F2' && state.paired && !e.target.matches('input,textarea')) {
      e.preventDefault();
      rename();
    }
  });
  listen(render);
  render();
}
