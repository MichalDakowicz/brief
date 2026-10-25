import { chat, html, icon, update, subscribe, announce } from './chat-state.js';
import { questions } from './answer-data.js';
export function initChatWaiting(dialogs) {
  const dock = document.querySelector('#chat-waiting'),
    tucked = document.querySelector('#chat-tucked');
  const composer = document.querySelector('#chat-reply');
  const fixtures = [
    {
      question: questions.multiple[0].question,
      choices: [
        ...questions.multiple[0].choices,
        ['decide after the e2e run.', 'i run it first and ask again with the numbers.'],
      ],
    },
    questions.auth[0],
  ];
  const drafts = fixtures.map(() => ({ picks: [], note: '' }));
  let index = 0,
    hidden = false,
    previousMode,
    approvalNote = '',
    interruptedTyping = false;
  const sim = document.querySelector('#chat-scenario');
  sim.addEventListener('pointerdown', () => (interruptedTyping = document.activeElement === composer));
  function label() {
    return chat.mode === 'approval' ? 'wants to run a command' : 'asks';
  }
  function hide() {
    hidden = true;
    render();
    composer.focus();
    announce('waiting panel tucked away');
  }
  function show() {
    hidden = false;
    render();
    dock.querySelector('button[data-later]')?.focus();
  }
  function result(type, label, values = {}) {
    update({ records: [...chat.records, { type, label, ...values }], mode: 'run', run: 'running' });
    document.querySelector('#chat-scenario').value = 'run';
    composer.focus();
  }
  function approval(action) {
    result(
      'approval',
      action === 'once'
        ? 'allowed once · you'
        : action === 'here'
          ? 'allowed for this chat · you'
          : 'denied · you',
      { content: 'rm -rf .next && npm run build', note: action === 'deny' ? approvalNote : '' },
    );
    approvalNote = '';
  }
  function answer() {
    const draft = drafts[index],
      question = fixtures[index];
    if (!draft.picks.length && !draft.note.trim()) return;
    result(
      'answer',
      'answered · you picked ' +
        (draft.picks.join(' + ') || 'a note') +
        (draft.note.trim() ? ' · a note' : ''),
      {
        question: question.question,
        content: draft.picks.map((pick) => `${pick} · ${question.choices[pick - 1].join(' ')}`).join('\n'),
        note: draft.note,
      },
    );
    drafts[index] = { picks: [], note: '' };
  }
  function wave() {
    dialogs.wave(() => {
      result('waved', 'waved off · you', { question: fixtures[index].question });
      drafts[index] = { picks: [], note: '' };
    });
  }
  function sync() {
    if (chat.mode === 'approval') {
      const hasNote = !!approvalNote.trim();
      dock.querySelector('[data-approval="deny"]').innerHTML =
        `deny${hasNote ? ' · note<kbd>ctrl enter</kbd>' : '<kbd>d</kbd>'}`;
      dock.querySelector('[data-approval="deny"]').classList.toggle('primary', hasNote);
      dock.querySelector('[data-approval="once"]').innerHTML =
        `allow once${hasNote ? '' : '<kbd>ctrl enter</kbd>'}`;
      dock.querySelector('[data-approval="once"]').classList.toggle('primary', !hasNote);
    } else {
      const draft = drafts[index],
        send = dock.querySelector('[data-send-answer]');
      dock
        .querySelectorAll('[data-pick]')
        .forEach((button) =>
          button.setAttribute('aria-pressed', draft.picks.includes(Number(button.dataset.pick))),
        );
      send.disabled = !draft.picks.length && !draft.note.trim();
      send.innerHTML = `send${draft.picks.length ? ' ' + [...draft.picks].sort().join(' + ') : ''}${draft.note.trim() ? ' · note' : ''}<kbd>ctrl enter</kbd>`;
    }
  }
  function render() {
    const waiting = ['approval', 'question'].includes(chat.mode);
    if (previousMode !== chat.mode) hidden = false;
    previousMode = chat.mode;
    dock.hidden = !waiting || hidden;
    tucked.hidden = !waiting || !hidden;
    if (!waiting) return;
    tucked.innerHTML = `<span class="amber">claude ${label()}</span><span>${chat.mode === 'question' ? html(fixtures[index].question) : 'rm -rf .next && npm run build'}</span><button data-bring-back>${chat.mode === 'question' ? 'answer' : 'review'}<kbd>a</kbd></button>`;
    dock.innerHTML =
      `<header><span class="amber">${icon(chat.mode === 'approval' ? 'shield' : 'fail', 14)}</span><span>claude ${chat.mode === 'approval' ? 'wants to run a command · in ~/dev/brief' : 'asks'}</span>${chat.mode === 'question' ? `<span class="question-pager">${index + 1} of ${fixtures.length}<button data-page="-1" aria-label="Previous question">[</button><button data-page="1" aria-label="Next question">]</button></span>` : ''}<button data-later>later <kbd>esc</kbd></button><button data-later aria-label="Tuck waiting panel away">${icon('x', 14)}</button></header>` +
      (chat.mode === 'approval'
        ? `<code class="approval-command">${icon('term', 14)}rm -rf .next &amp;&amp; npm run build</code><div class="wait-note"><input id="wait-note" aria-label="Instruction for claude" placeholder="or tell claude what to do instead" value="${html(approvalNote)}"><div class="approval-buttons"><button data-approval="deny">deny</button><button data-approval="here">allow it here<kbd>h</kbd></button><button data-approval="once" class="primary">allow once</button></div></div>`
        : `<h2>${html(fixtures[index].question)}</h2><div class="wait-choices">${fixtures[index].choices.map(([title, copy], i) => `<button data-pick="${i + 1}" aria-pressed="false"><span class="pick-number">${i + 1}</span><span><b>${html(title)}</b> ${html(copy)}</span></button>`).join('')}</div><div class="wait-note"><input id="wait-note" aria-label="Answer note" placeholder="or write your own, as a note" value="${html(drafts[index].note)}"><button data-wave-off>wave off</button><button data-send-answer class="primary">send</button></div>`);
    sync();
    if (
      !hidden &&
      !interruptedTyping &&
      document.activeElement !== composer &&
      !dock.contains(document.activeElement)
    )
      dock.querySelector('[data-pick], [data-approval]')?.focus({ preventScroll: true });
    interruptedTyping = false;
  }
  dock.oninput = (event) => {
    if (chat.mode === 'approval') approvalNote = event.target.value;
    else drafts[index].note = event.target.value;
    sync();
  };
  dock.onclick = (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.hasAttribute('data-later')) hide();
    if (button.dataset.approval) approval(button.dataset.approval);
    if (button.dataset.pick) {
      const number = Number(button.dataset.pick),
        draft = drafts[index];
      draft.picks = draft.picks.includes(number)
        ? draft.picks.filter((pick) => pick !== number)
        : [...draft.picks, number];
      sync();
    }
    if (button.hasAttribute('data-send-answer')) answer();
    if (button.hasAttribute('data-wave-off')) wave();
    if (button.dataset.page) {
      index = (index + Number(button.dataset.page) + fixtures.length) % fixtures.length;
      render();
    }
  };
  tucked.onclick = show;
  document.addEventListener(
    'keydown',
    (event) => {
      if (document.querySelector('dialog[open]') || !['approval', 'question'].includes(chat.mode)) return;
      if (hidden) {
        if (event.key.toLowerCase() === 'a' && !event.target.closest('input,textarea')) {
          event.preventDefault();
          event.stopImmediatePropagation();
          show();
        }
        return;
      }
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopImmediatePropagation();
        hide();
        return;
      }
      if (event.target === composer) return;
      const typing = event.target.matches('input,textarea');
      if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
        event.preventDefault();
        chat.mode === 'approval' ? approval(approvalNote.trim() ? 'deny' : 'once') : answer();
      } else if (!typing && chat.mode === 'approval' && ['d', 'h'].includes(event.key.toLowerCase())) {
        event.preventDefault();
        approval(event.key.toLowerCase() === 'd' ? 'deny' : 'here');
      } else if (!typing && chat.mode === 'question' && /^[1-8]$/.test(event.key)) {
        event.preventDefault();
        dock.querySelector(`[data-pick="${event.key}"]`)?.click();
      } else if (!typing && chat.mode === 'question' && ['[', ']'].includes(event.key)) {
        event.preventDefault();
        index = (index + (event.key === '[' ? -1 : 1) + fixtures.length) % fixtures.length;
        render();
      } else if (event.key === 'Tab' && !event.shiftKey && event.target.closest('.wait-choices')) {
        event.preventDefault();
        dock.querySelector('input').focus();
      }
    },
    true,
  );
  subscribe(render);
  return { hide, show, isWaiting: () => ['approval', 'question'].includes(chat.mode), tucked: () => hidden };
}
