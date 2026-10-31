import { state, jobs, change, emit, html, icon, announce, boundary } from './desk-state.js';
import { initDeskOverlays } from './desk-overlays.js';
import { initDeskPage } from './desk-page.js';
import { initDeskJobs } from './desk-jobs.js';
import { initDeskPairing } from './desk-pairing.js';
import { initDeskLook } from './desk-look.js';
const symbols = document.createElement('div');
symbols.hidden = true;
symbols.innerHTML = await (await fetch('desk-icons.svg')).text();
document.body.append(symbols);
document
  .querySelectorAll('[data-icon]')
  .forEach((node) => (node.innerHTML = icon(node.dataset.icon, Number(node.dataset.size) || 18)));
try {
  document.body.dataset.motion = localStorage.getItem('brief.w001.motion') || 'system';
} catch {}
const art = (await (await fetch('desk-screen.html')).text()).replace('dsk8 ring', 'dsk8');
const qr = await (await fetch('desk-build-code.html')).text();
const ui = initDeskOverlays();
initDeskPage(art);
initDeskJobs(ui);
initDeskLook(art, qr);
initDeskPairing(ui);
function layout() {
  const split = state.split && state.view !== 'desk';
  document.body.classList.toggle('desk-split', split);
  document.body.dataset.deskView = state.view;
  const chatBeside = split && state.view === 'screen' && state.chatBeside;
  document.querySelector('#desk-chat').hidden = !chatBeside;
  document.querySelector('#desk-scroll').hidden = chatBeside || !state.paired || (!split && state.view !== 'desk');
  document.querySelector('#desk-detail').hidden = state.view !== 'output';
}
document.addEventListener('desk:build-sheet', ({ detail: { qr } }) => {
  ui.modal(
    'brief 1.4.0 · apk · 38 MB',
    `<div class="build-code">${qr}<div><b>to a phone</b><p>scan it with the phone’s camera. it downloads from michu-pc over the same wi-fi.</p></div></div><button class="build-option" data-download>${icon('dl', 18)}<span>download it here<em>to this computer</em></span></button><button class="build-option" data-install>${icon('phone', 18)}<span>install on pixel 8<em>on michu-pc · usb</em></span></button>`,
    null,
    () => {},
  );
  document.querySelector('[data-download]').onclick = () => boundary('download build from michu-pc · prototype');
  document.querySelector('[data-install]').onclick = () => {
    document.querySelector('#desk-dialog').close();
    change({ view: 'phone', control: 'asking' });
    announce('test phone asks for PC consent');
  };
});
document.addEventListener('desk:answer', () => {
  location.href = 'W701-chats.html?chat=redirect';
});
document
  .querySelectorAll('[data-chats-boundary]')
  .forEach((button) => (button.onclick = () => boundary(button.dataset.chatsBoundary)));
document.querySelector('[data-chats-boundary="new chat · W702"]').onclick = () => {
  if (!state.paired) emit('pair-mode', { mode: 'empty' });
  else location.href = 'W701-chats.html';
};
document.querySelector('[data-chats-boundary="desk · W801"]').onclick = () => {
  if (state.paired) change({ view: 'desk', split: false, full: false, control: 'watching' });
  else document.querySelector('#pair-code')?.focus();
};
document.querySelector('#desk-simulation').onchange = (e) => {
  const value = e.target.value;
  if (['online', 'offline', 'away', 'self'].includes(value)) {
    change({ mode: value, view: 'desk', full: false, split: false });
    if (value === 'online') {
      jobs
        .filter((job) => job.result === 'queued')
        .forEach((job) => {
          job.result = 'running';
          job.meta = 'running · 40s';
          job.time = 'now';
        });
      change();
    }
  } else if (value === 'unpaired' || value === 'expired')
    emit('pair-mode', { mode: value === 'expired' ? 'expired' : 'empty' });
  else if (value === 'passed' || value === 'failed') emit('finish', { failed: value === 'failed' });
  else if (value === 'allowed') emit('control-granted');
};
document.querySelector('#desk-scroll').onscroll = () =>
  document.body.classList.toggle('desk-scrolled', document.querySelector('#desk-scroll').scrollTop > 120);
const params = new URLSearchParams(location.search);
if (params.has('pair')) emit('pair-mode', { mode: 'empty' });
if (params.has('screen')) change({ view: 'screen' });
import { listen } from './desk-state.js';
listen(layout);
layout();

if (params.has('preview')) change({ view: 'page', port: params.get('preview'), split: false });

document.addEventListener('keydown', (event) => {
  if (
    event.key === 'a' &&
    !event.shiftKey &&
    state.view === 'desk' &&
    !event.target.matches('input,textarea') &&
    !document.querySelector('dialog[open]')
  ) {
    event.preventDefault();
    emit('answer');
  }
});
