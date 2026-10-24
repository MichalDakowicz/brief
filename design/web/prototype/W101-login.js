import { initProviders } from './W101-providers.js';
import { initPhone } from './W101-phone.js';
const column = document.querySelector('#login');
const panels = ['options', 'email-panel', 'phone-panel', 'signing'];
const lockup = document.querySelector('#lockup');
const motion = document.querySelector('#motion');
let entryTimer;
let generation = 0;
let mode = 'sign in';
let providerApi;
let phoneApi;
const reduced = () =>
  motion.value === 'reduced' ||
  (motion.value === 'system' && matchMedia('(prefers-reduced-motion: reduce)').matches);
try {
  motion.value = localStorage.getItem('brief.w001.motion') || 'system';
} catch {
  /* Use system preference. */
}
function announce(text) {
  document.querySelector('#status').textContent = text;
}
function show(name) {
  panels.forEach((id) => (document.querySelector('#' + id).hidden = id !== name));
  column.classList.toggle('compact', name === 'email-panel' || name === 'phone-panel');
  document.querySelector('#outcome-control').hidden = name === 'phone-panel' || name === 'signing';
  document.querySelector('#phone-scanned').hidden =
    name !== 'phone-panel' || phoneApi?.state() !== 'ready';
  document.querySelector('#phone-approve').hidden =
    name !== 'phone-panel' || phoneApi?.state() !== 'scanned';
  document.querySelector('#phone-expire').hidden =
    name !== 'phone-panel' || phoneApi?.state() === 'expired';
}
function finishEntry() {
  clearTimeout(entryTimer);
  column.classList.remove('entering');
  lockup.classList.remove('entry-lockup');
  document
    .querySelectorAll('.entry-anim')
    .forEach((element) => element.classList.remove('entry-anim'));
  column.classList.add('ready');
  column.inert = false;
}
function start() {
  generation++;
  clearTimeout(entryTimer);
  providerApi?.cancel();
  phoneApi?.stop();
  document.body.classList.remove('signing', 'handoff', 'arrived');
  document.querySelector('#landing').hidden = true;
  column.hidden = false;
  column.className = 'column';
  document.querySelector('#toast').hidden = true;
  document.querySelectorAll('.flying').forEach((mark) => mark.remove());
  void column.offsetWidth;
  show('options');
  document.body.dataset.motion = reduced() ? 'reduced' : 'full';
  if (document.querySelector('#entry').value === 'signed-in') {
    land(true);
    return;
  }
  if (reduced()) {
    column.classList.add('reduced-entry');
    finishEntry();
    return;
  }
  column.inert = true;
  column.classList.add('entering');
  lockup.classList.add('entry-lockup');
  lockup.querySelector('.mk').classList.add('entry-anim');
  entryTimer = setTimeout(finishEntry, 7200);
}
function land(alreadySignedIn = false) {
  const current = ++generation;
  finishEntry();
  const mark = lockup.querySelector('.mk');
  const origin = mark.getBoundingClientRect();
  document.querySelector('#landing').hidden = false;
  if (alreadySignedIn || reduced()) {
    column.hidden = true;
    document.body.classList.add('handoff', 'arrived');
    document.querySelector('#landing .mk').classList.add('tuck');
    document.querySelector('.dump-field textarea').focus();
    return;
  }
  const flying = mark.cloneNode(true);
  flying.classList.add('flying');
  Object.assign(flying.style, {
    left: origin.left + 'px',
    top: origin.top + 'px',
    width: origin.width + 'px',
    height: origin.height + 'px',
  });
  document.body.append(flying);
  document.body.classList.add('handoff');
  column.classList.add('leaving');
  requestAnimationFrame(() =>
    requestAnimationFrame(() =>
      Object.assign(flying.style, { left: '23px', top: '18px', width: '22px', height: '22px' }),
    ),
  );
  setTimeout(() => {
    flying.remove();
    if (current !== generation) return;
    column.hidden = true;
    document.body.classList.add('arrived');
    document.querySelector('.dump-field textarea').focus();
    announce('signed in · dump');
  }, 450);
}
function signIn() {
  const current = ++generation;
  providerApi.cancel();
  phoneApi.stop();
  show('signing');
  document.body.classList.add('signing');
  announce('signing you in');
  setTimeout(
    () => {
      if (current === generation) land();
    },
    reduced() ? 200 : 700,
  );
}
providerApi = initProviders({ show, signIn, announce });
document.querySelector('#phone').addEventListener('click', () => providerApi.cancel());
phoneApi = initPhone({ show, signIn, announce });
document.addEventListener('pointerdown', (event) => {
  if (column.classList.contains('entering') && !event.target.closest('.simulation')) {
    finishEntry();
    event.preventDefault();
  }
});
document.addEventListener('keydown', (event) => {
  if (column.classList.contains('entering')) {
    finishEntry();
    event.preventDefault();
  }
});
document.querySelector('#replay').addEventListener('click', start);
document.querySelector('#entry').addEventListener('change', start);
motion.addEventListener('change', () => {
  try {
    localStorage.setItem('brief.w001.motion', motion.value);
  } catch {
    /* Preview remains usable. */
  }
  start();
});
document.querySelector('#email').addEventListener('click', () => {
  providerApi.cancel();
  show('email-panel');
  document.querySelector('#address').focus();
});
document.querySelectorAll('.back').forEach((button) =>
  button.addEventListener('click', () => {
    providerApi.cancel();
    phoneApi.stop();
    show('options');
    document.querySelector('#email').focus();
  }),
);
document.querySelectorAll('[data-mode]').forEach((button) =>
  button.addEventListener('click', () => {
    mode = button.dataset.mode;
    document
      .querySelectorAll('[data-mode]')
      .forEach((tab) => tab.setAttribute('aria-selected', String(tab === button)));
    document.querySelector('#submit span').textContent = mode;
    document.querySelector('#forgot').hidden = mode === 'create';
    clearError();
  }),
);
function clearError() {
  document.querySelector('#forgot').hidden = mode === 'create';
  document.querySelector('#email-error').hidden = true;
  document.querySelector('#address').removeAttribute('aria-invalid');
  document.querySelector('#password').removeAttribute('aria-invalid');
  document.querySelector('.password').classList.remove('bad');
}
document.querySelector('#email-form').addEventListener('input', clearError);
document.querySelector('#email-form').addEventListener('submit', (event) => {
  event.preventDefault();
  clearError();
  const address = document.querySelector('#address'),
    password = document.querySelector('#password');
  if (!address.validity.valid || !address.value) {
    address.setAttribute('aria-invalid', 'true');
    address.focus();
    address.reportValidity();
    return;
  }
  if (!password.value) {
    password.setAttribute('aria-invalid', 'true');
    password.focus();
    return;
  }
  if (document.querySelector('#outcome').value === 'failure') {
    document.querySelector('#email-error').hidden = false;
    document.querySelector('#forgot').hidden = true;
    document.querySelector('.password').classList.add('bad');
    password.setAttribute('aria-invalid', 'true');
    announce("that password doesn't match");
    return;
  }
  try {
    localStorage.setItem('brief.w101.last-used', 'email');
  } catch {
    /* Review only. */
  }
  signIn();
});
document.querySelector('#show-password').addEventListener('click', (event) => {
  const input = document.querySelector('#password');
  const show = input.type === 'password';
  input.type = show ? 'text' : 'password';
  event.currentTarget.setAttribute('aria-pressed', String(show));
  event.currentTarget.setAttribute('aria-label', show ? 'hide password' : 'show password');
});
document.querySelectorAll('[data-boundary]').forEach((button) =>
  button.addEventListener('click', () => {
    announce(button.dataset.boundary);
    document.dispatchEvent(
      new CustomEvent('prototype:navigate', { detail: { action: button.dataset.boundary } }),
    );
  }),
);
const returned = new URLSearchParams(location.search).get('returned');
if (returned) {
  finishEntry();
  providerApi.complete(returned);
  history.replaceState(null, '', location.pathname);
} else start();
