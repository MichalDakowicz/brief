import { html, icon, update, toast } from './inbox-state.js';
import { questions, draftFor, saveDraft } from './answer-data.js';

export function initAnswer() {
  const sheet = document.querySelector('#answer-sheet');
  const confirm = document.querySelector('#answer-wave-confirm');
  const note = sheet.querySelector('textarea');
  const send = sheet.querySelector('[data-send-answer]');
  const options = sheet.querySelector('#answer-options');
  let queue = [],
    index = 0,
    trigger,
    draft;
  const pending = {};
  const current = () => queue[index];
  function save() {
    saveDraft(current().id, draft);
  }
  function sync() {
    options.querySelectorAll('button').forEach((button, i) => {
      button.setAttribute('aria-pressed', draft.picks.includes(i + 1));
    });
    const picks = [...draft.picks].sort().join(' + ');
    send.disabled = !picks && !draft.note.trim();
    const label = send.disabled
      ? 'pick or write'
      : 'send ' +
        [picks, draft.note.trim() && 'note', index < queue.length - 1 && 'next']
          .filter(Boolean)
          .join(' · ');
    send.innerHTML = `${label}<kbd>ctrl enter</kbd>`;
    save();
  }
  function render() {
    const question = current();
    draft = structuredClone(draftFor(question.id));
    sheet.querySelector('#answer-title').innerHTML = icon('k-question') + html(question.title);
    sheet.querySelector('#answer-meta').textContent = question.meta;
    sheet.querySelector('#answer-question').textContent = question.question;
    const pager = sheet.querySelector('#answer-pager');
    pager.hidden = queue.length < 2;
    pager.querySelector('span').textContent = `${index + 1} of ${queue.length}`;
    pager.querySelector('[data-previous]').disabled = index === 0;
    pager.querySelector('[data-next]').disabled = index === queue.length - 1;
    options.innerHTML = question.choices
      .map(
        ([title, copy], i) =>
          `<button type="button" aria-pressed="false" data-choice="${i + 1}"><span class="answer-number">${i + 1}</span><span><b>${html(title)}</b> ${html(copy)}</span></button>`,
      )
      .join('');
    note.value = draft.note;
    sheet.querySelector('#answer-keys').textContent = question.choices.length
      ? '1 – 8 pick · tab the note · esc later, it stays a draft'
      : 'esc later, it stays a draft';
    sync();
  }
  function focusQuestion() {
    (current().choices.length ? options.querySelector('button') : note).focus();
  }
  function open(anchor = document.activeElement) {
    if (sheet.open) return;
    trigger = anchor;
    const mode = document.querySelector('#answer-scenario').value;
    queue = pending[mode] ||= [...questions[mode]];
    index = 0;
    render();
    sheet.showModal();
    focusQuestion();
  }
  function close() {
    save();
    sheet.close();
    if (trigger?.isConnected) trigger.focus();
    else document.querySelector('[data-inbox-row]')?.focus();
  }
  async function settle(waved = false) {
    saveDraft(current().id, null);
    if (queue.length > 1) {
      queue.splice(index, 1);
      index = Math.min(index, queue.length - 1);
      render();
      focusQuestion();
      return;
    }
    sheet.close();
    const offline = document.querySelector('#answer-offline').checked;
    const row = document.querySelector('[data-inbox-row="auth"]');
    const full =
      document.body.dataset.motion === 'full' ||
      (document.body.dataset.motion !== 'reduced' &&
        !matchMedia('(prefers-reduced-motion: reduce)').matches);
    if (row && full)
      await row.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200 }).finished;
    update({ needs: false });
    toast(
      offline
        ? 'saved · goes when michu-pc is back'
        : waved
          ? 'waved off · back on it in brief'
          : 'sent · back on it in brief',
    );
    document.querySelector('[data-inbox-row]')?.focus();
  }
  function step(amount) {
    const next = index + amount;
    if (next < 0 || next >= queue.length) return;
    save();
    index = next;
    render();
    focusQuestion();
  }
  options.onclick = (event) => {
    const button = event.target.closest('[data-choice]');
    if (!button) return;
    const number = Number(button.dataset.choice);
    draft.picks = draft.picks.includes(number)
      ? draft.picks.filter((pick) => pick !== number)
      : [...draft.picks, number];
    sync();
  };
  note.oninput = () => {
    draft.note = note.value;
    sync();
  };
  send.onclick = () => {
    if (!send.disabled) settle();
  };
  sheet.querySelector('[data-previous]').onclick = () => step(-1);
  sheet.querySelector('[data-next]').onclick = () => step(1);
  sheet.querySelector('[data-wave-answer]').onclick = () => {
    confirm.querySelector('p').textContent =
      current().question +
      ' claude carries on without an answer, and it stops holding the brief up.';
    confirm.showModal();
    confirm.querySelector('[data-keep-answer]').focus();
  };
  function keep() {
    confirm.close();
    sheet.querySelector('[data-wave-answer]').focus();
  }
  confirm.querySelector('[data-keep-answer]').onclick = keep;
  confirm.querySelector('[data-confirm-wave]').onclick = () => {
    confirm.close();
    settle(true);
  };
  confirm.oncancel = (event) => {
    event.preventDefault();
    keep();
  };
  confirm.onkeydown = (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      confirm.close();
      settle(true);
    }
  };
  sheet.oncancel = (event) => {
    event.preventDefault();
    close();
  };
  sheet.addEventListener('click', (event) => {
    if (event.target !== sheet) return;
    const box = sheet.getBoundingClientRect();
    if (
      event.clientX < box.left ||
      event.clientX > box.right ||
      event.clientY < box.top ||
      event.clientY > box.bottom
    )
      close();
  });
  sheet.addEventListener('keydown', (event) => {
    const typing = event.target === note;
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault();
      if (!send.disabled) settle();
    } else if (!typing && !event.ctrlKey && !event.metaKey && /^[1-8]$/.test(event.key)) {
      event.preventDefault();
      options.querySelector(`[data-choice="${event.key}"]`)?.click();
    } else if (!typing && ['[', ']'].includes(event.key)) {
      event.preventDefault();
      step(event.key === '[' ? -1 : 1);
    } else if (event.key === 'Tab' && !event.shiftKey && event.target.closest('#answer-options')) {
      event.preventDefault();
      note.focus();
    }
  });
  document.addEventListener('prototype:navigate', (event) => {
    if (event.detail.action === 'answer brief') open();
  });
  document.querySelector('#answer-scenario').onchange = (event) => {
    delete pending[event.target.value];
    update({ needs: true });
  };
  return { open };
}
