import { html, icon, update, toast } from './inbox-state.js';
import { questions } from './answer-data.js';
import { initAnswerSheet } from './answer-sheet.js';
export function initAnswer() {
  const pending = {};
  const controller = initAnswerSheet({
    html,
    icon,
    getQuestions: () =>
      (pending[document.querySelector('#answer-scenario').value] ||= [
        ...questions[document.querySelector('#answer-scenario').value],
      ]),
    onSettled: ({ question }) => {
      const mode = document.querySelector('#answer-scenario').value;
      pending[mode] = pending[mode].filter((item) => item !== question);
    },
    focusFallback: () => document.querySelector('[data-inbox-row]')?.focus(),
    onFinished: async ({ waved }) => {
      const row = document.querySelector('[data-inbox-row="auth"]');
      const full =
        document.body.dataset.motion === 'full' ||
        (document.body.dataset.motion !== 'reduced' &&
          !matchMedia('(prefers-reduced-motion: reduce)').matches);
      if (row && full) await row.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200 }).finished;
      update({ needs: false });
      toast(
        document.querySelector('#answer-offline').checked
          ? 'saved · goes when michu-pc is back'
          : waved
            ? 'waved off · back on it in brief'
            : 'sent · back on it in brief',
      );
      document.querySelector('[data-inbox-row]')?.focus();
    },
  });
  document.addEventListener('prototype:navigate', (event) => {
    if (event.detail.action === 'answer brief') controller.open();
  });
  document.querySelector('#answer-scenario').onchange = (event) => {
    delete pending[event.target.value];
    update({ needs: true });
  };
  return controller;
}
