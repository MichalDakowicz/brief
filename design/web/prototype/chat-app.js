import { chat, icon, update, subscribe, boundary, announce } from './chat-state.js';
import { initChatDialogs } from './chat-dialogs.js';
import { initChatStream } from './chat-stream.js';
import { initChatWaiting } from './chat-waiting.js';
import { initComposer } from './composer-core.js';
const symbols = document.createElement('div');
symbols.hidden = true;
symbols.innerHTML = await (await fetch('chat-icons.svg')).text();
document.body.append(symbols);
document
  .querySelectorAll('[data-icon]')
  .forEach((node) => (node.innerHTML = icon(node.dataset.icon, Number(node.dataset.size) || 18)));
try {
  document.body.dataset.motion = localStorage.getItem('brief.w001.motion') || 'system';
} catch {
  /* System preference. */
}
const dialogs = initChatDialogs();
initChatStream(dialogs);
const waiting = initChatWaiting(dialogs);
initComposer(waiting);
const reply = document.querySelector('#chat-reply'),
  stopButton = document.querySelector('#chat-stop');
let armedAt = 0,
  armTimer;
function disarm() {
  armedAt = 0;
  stopButton.classList.remove('armed');
  document.querySelector('#chat-stop-hint').hidden = true;
  clearTimeout(armTimer);
}
function stop() {
  if (chat.run !== 'running') return;
  disarm();
  update({ run: 'stopped', mode: 'run' });
  reply.focus();
  announce('stopped this run · files stay as they are');
}
stopButton.onclick = stop;
document.addEventListener('pointerdown', (event) => {
  if (event.target !== stopButton && !stopButton.contains(event.target)) disarm();
});
document.querySelector('#chat-scenario').onchange = (event) => {
  disarm();
  update({
    mode: event.target.value,
    run: ['checkpoint', 'done'].includes(event.target.value) ? 'done' : 'running',
    showReply: true,
    records: [],
  });
};
document
  .querySelectorAll('[data-chat-boundary]')
  .forEach((button) => (button.onclick = () => boundary(button.dataset.chatBoundary)));
function render() {
  document.querySelector('#chat-meta').innerHTML =
    `brief · <em>claude</em> · michu-pc${chat.run === 'stopped' ? ' · stopped' : chat.run === 'done' ? ' · done' : chat.mode === 'approval' ? ' · waits on you' : chat.mode === 'question' ? ' · asks you' : ''}`;
  stopButton.disabled = chat.run !== 'running';
  reply.placeholder = chat.run === 'stopped' ? 'carry on from here…' : 'reply to claude…';
}

document.addEventListener('keydown', (event) => {
  if (
    document.querySelector('dialog[open]') ||
    event.target.closest('#chat-waiting') ||
    event.target.matches('input,select')
  )
    return;
  if (event.key !== 'Escape') {
    disarm();
    return;
  }
  if (waiting.isWaiting()) return;
  if (chat.run !== 'running') return;
  event.preventDefault();
  const now = performance.now();
  if (armedAt && now - armedAt < 2000) stop();
  else {
    armedAt = now;
    stopButton.classList.add('armed');
    document.querySelector('#chat-stop-hint').hidden = false;
    armTimer = setTimeout(disarm, 2000);
  }
});
const dockWrap = document.querySelector('#chat-dock-wrap');
new ResizeObserver(
  () => (document.querySelector('#chat-scroll').style.paddingBottom = dockWrap.offsetHeight + 36 + 'px'),
).observe(dockWrap);
subscribe(render);
update();

const embedParams = new URLSearchParams(location.search);
if (embedParams.has('embedded')) {
  document.body.classList.add('chat-embedded');
  if (embedParams.get('waiting') === 'approval') {
    document.querySelector('#chat-scenario').value = 'approval';
    document.querySelector('#chat-scenario').dispatchEvent(new Event('change'));
  }
}
