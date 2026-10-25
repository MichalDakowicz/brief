import { rows, emit } from './W004-core.js';
import { dropRow } from './W004-toasts.js';
const confirm = document.querySelector('#confirm');
const answer = document.querySelector('#answer');
const note = document.querySelector('#answer-note');
const selected = new Set([0]);
let opener;
let dropping = [];
const choices = [
  [
    'google first.',
    'most of your testers already sign in with google, and the provider is one block in the auth config; github can follow the same route later.',
  ],
  [
    'github first.',
    'brief is a dev tool, so github fits who uses it, and the same token can link repos to projects later on.',
  ],
  [
    'both at once.',
    'they share the callback route and the session code, so the second one is about an hour more.',
  ],
  [
    'email only for now.',
    'leave oauth until the database move, so you set up providers once, on the new server.',
  ],
];
function renderChoices() {
  document.querySelector('#choices').innerHTML = choices
    .map(
      ([title, copy], index) =>
        `<button class="choice" role="checkbox" aria-checked="${selected.has(index)}" data-choice="${index}"><span class="choice-number">${index + 1}</span><span><b>${title}</b> ${copy}</span></button>`,
    )
    .join('');
  const send = document.querySelector('#send');
  send.textContent = `send${
    selected.size
      ? ' ' +
        [...selected]
          .sort()
          .map((index) => index + 1)
          .join(', ')
      : ''
  }${note.value.trim() ? ' · note' : ''}`;
  send.disabled = !selected.size && !note.value.trim();
}
function close(dialog) {
  dialog.close();
  if (opener?.isConnected) opener.focus();
  else document.querySelector(`[data-row="${dropping[0]}"] .entry-main`)?.focus();
}
function open(dialog, trigger) {
  if (confirm.open) confirm.close();
  if (answer.open) answer.close();
  opener = trigger;
  dialog.showModal();
}
export function openConfirm(id, trigger) {
  dropping = Array.isArray(id) ? id : [id];
  document.querySelector('#confirm-copy').textContent =
    `${rows.find((row) => row.id === dropping[0]).title} goes to the archive with its lines; undo stays for a few seconds.`;
  document.querySelector('#confirm-title').textContent =
    dropping.length > 1 ? 'drop these briefs?' : 'drop this brief?';
  if (dropping.length > 1)
    document.querySelector('#confirm-copy').textContent =
      dropping.length + ' briefs go to the archive with their lines; undo stays for a few seconds.';
  open(confirm, trigger);
  document.querySelector('#keep').focus();
}
export function openAnswer(trigger) {
  open(answer, trigger);
  document.querySelector('[data-choice="0"]').focus();
}
document.querySelector('#keep').addEventListener('click', () => close(confirm));
document.querySelector('#drop').addEventListener('click', () => {
  close(confirm);
  dropRow(dropping);
});
document.querySelector('#choices').addEventListener('click', (event) => {
  const choice = event.target.closest('[data-choice]');
  if (!choice) return;
  const index = Number(choice.dataset.choice);
  if (selected.has(index)) selected.delete(index);
  else selected.add(index);
  renderChoices();
  document.querySelector(`[data-choice="${index}"]`).focus();
});
note.addEventListener('input', renderChoices);
document.querySelector('#wave-off').addEventListener('click', () => {
  emit('wave off', { brief: 'auth' });
  close(answer);
});
document.querySelector('#send').addEventListener('click', () => {
  emit('answer', { choices: [...selected].map((index) => index + 1), note: note.value });
  close(answer);
});
for (const dialog of [confirm, answer]) {
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    close(dialog);
  });
  dialog.addEventListener('click', (event) => {
    const box = dialog.getBoundingClientRect();
    const outside =
      event.clientX < box.left ||
      event.clientX > box.right ||
      event.clientY < box.top ||
      event.clientY > box.bottom;
    if (
      event.target === dialog &&
      outside &&
      (dialog === confirm || (!note.value && !selected.size))
    )
      close(dialog);
  });
  dialog.addEventListener('keydown', (event) => {
    if (event.key === 'Tab') {
      const controls = [...dialog.querySelectorAll('button:not(:disabled), textarea')];
      const index = controls.indexOf(document.activeElement);
      event.preventDefault();
      controls[(index + (event.shiftKey ? -1 : 1) + controls.length) % controls.length].focus();
    }
    if (dialog === confirm && event.key === 'Enter') {
      event.preventDefault();
      document.querySelector('#drop').click();
    }
  });
}
renderChoices();
