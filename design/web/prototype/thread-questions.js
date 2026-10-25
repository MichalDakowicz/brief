import { icon, html, update, subscribe, toast } from './brief-state.js';
import { thread, change } from './thread-state.js';
import { questions } from './answer-data.js';
import { initAnswerSheet } from './answer-sheet.js';
export function initThreadQuestions() {
  const region = document.querySelector('#thread-questions');
  const waiting = { ...questions.multiple[0], status: 'waiting' };
  const settled = [
    {
      ...questions.auth[0],
      status: 'answered',
      picks: [2, 3],
      note: 'keep the provider list in one place so google is a one-line add',
    },
    {
      id: 'loop-log',
      status: 'waved',
      question: 'should the loop counter go to the server log too?',
      choices: [],
      meta: 'codex · 1d',
    },
  ];
  const answer = initAnswerSheet({
    html,
    icon,
    getQuestions: () => thread.questions.filter((question) => question.status === 'waiting'),
    onSettled: ({ question, draft, waved }) => {
      question.status = waved ? 'waved' : 'answered';
      question.picks = draft.picks;
      question.note = draft.note;
      update({ status: 'on it', agent: 'claude' });
      toast(waved ? 'waved off · back on it in brief' : 'sent · back on it in brief');
      document.querySelector('#brief-thought').focus();
    },
  });
  function render() {
    region.hidden = !thread.questions.length;
    const waits = thread.questions.filter((q) => q.status === 'waiting').length;
    const answered = thread.questions.filter((q) => q.status === 'answered').length;
    const waved = thread.questions.filter((q) => q.status === 'waved').length;
    region.innerHTML =
      `<h2 class="sl ${waits ? 'amber' : ''}">questions<span class="r">${waits ? waits + ' waiting' : [answered && answered + ' answered', waved && waved + ' waved off'].filter(Boolean).join(' · ')}</span></h2>` +
      thread.questions
        .map(
          (q) =>
            `<article class="qa ${q.status === 'waved' ? 'off' : ''}"><span class="question-stamp ${q.status}">${icon(q.status === 'waiting' ? 'fail' : q.status === 'answered' ? 'check' : 'x', 12)}${q.status === 'waiting' ? 'waiting · claude · 12m' : q.status === 'answered' ? 'answered · claude · ' + (q.id === 'auth' ? '2h' : 'now') : 'waved off · ' + (q.id === 'loop-log' ? 'codex · 1d' : 'claude · now')}</span><p class="question-copy ${q.status === 'waiting' ? 'amber' : ''}">${html(q.question)}</p>${q.status === 'waiting' ? `<button class="question-answer">${icon('v-state', 14)}${q.choices.length} choices <kbd>a</kbd></button>` : q.status === 'answered' ? q.choices.map(([title], i) => `<div class="question-option ${(q.picks || []).includes(i + 1) ? 'picked' : ''}">${icon((q.picks || []).includes(i + 1) ? 'tick' : 'box', 16)}<span>${html(title.replace(/\.$/, ''))}</span></div>`).join('') + (q.note ? `<p class="question-note">— ${html(q.note)}</p>` : '') : ''}</article>`,
        )
        .join('');
  }
  region.onclick = (event) => {
    if (event.target.closest('.question-answer')) answer.open(event.target.closest('button'));
  };
  document.addEventListener('prototype:navigate', (event) => {
    if (
      event.detail.action.startsWith('answer brief') &&
      thread.questions.some((q) => q.status === 'waiting')
    )
      answer.open();
  });
  document.querySelector('#question-state').onchange = (event) => {
    const mode = event.target.value;
    change({
      questions: mode === 'waiting' ? [{ ...waiting }] : mode === 'settled' ? structuredClone(settled) : [],
    });
    update({
      status: mode === 'waiting' ? 'needs you' : mode === 'settled' ? 'on it' : 'up next',
      agent: mode === 'none' ? null : 'claude',
    });
  };
  subscribe(render);
  change({ questions: [{ ...waiting }] });
  update({ status: 'needs you', agent: 'claude' });
}
