import { $, $$, text, state, open, fixture } from './settings-app.js';
import { action, mint } from './settings-actions.js';

export function wireActions() {
  const selector = '.lp9, .b8, .cb9, .att, .so9, .cr9, .bt2 > span';
  document.addEventListener('click', async (event) => {
    const target = event.target.closest(selector);
    if (target && !target.closest('#settings-dialog')) {
      await action(target);
      return;
    }
    const row = event.target.closest('#settings-content .r9');
    if (row && !event.target.closest('.sw9') && $('.rr9 use[href="#i-chev"]', row)) await action(row);
    const choice = event.target.closest('.wo9 .o');
    if (choice)
      await open('digest', choice === choice.parentElement.firstElementChild ? 'digest' : 'digest-api');
    const plus = event.target.closest('.tk9');
    if (plus && text(plus) === '+') await action(plus);
  });
  document.addEventListener('keydown', (event) => {
    if (
      event.target.matches('.lp9, .b8, .cb9, .att, .so9, .cr9, .r9[role="button"], .wo9 .o, .tk9') &&
      ['Enter', ' '].includes(event.key)
    ) {
      if (!event.target.closest('#settings-dialog')) {
        event.preventDefault();
        event.target.click();
      }
    }
    if (event.ctrlKey && event.key === 'Enter' && !$('#settings-diff').hidden) {
      event.preventDefault();
      action($('.dft9 .b8'));
    }
    if (event.key === 'Escape' && !$('#settings-diff').hidden) $('#settings-diff').hidden = true;
    if (event.key === 'Enter' && event.target.matches('[data-edit="token name"]')) {
      event.preventDefault();
      mint();
    }
    if (event.target.closest('.piece-menu') && ['ArrowDown', 'ArrowUp'].includes(event.key)) {
      event.preventDefault();
      const buttons = $$('button', event.target.closest('.piece-menu'));
      buttons[
        (buttons.indexOf(event.target) + (event.key === 'ArrowDown' ? 1 : -1) + buttons.length) %
          buttons.length
      ].focus();
    }
  });
  const observer = new MutationObserver(() => {
    $$(selector + ', #settings-content .r9:has(.rr9 use[href="#i-chev"]), .wo9 .o, .tk9').forEach((node) => {
      if (node.closest('#settings-dialog') || node.tabIndex === 0 || node.closest('.sg9')) return;
      if (node.matches('.tk9') && text(node) !== '+') return;
      node.tabIndex = 0;
      node.setAttribute('role', 'button');
    });
  });
  observer.observe($('#settings-content'), { childList: true, subtree: true });
  $('#settings-dialog').addEventListener('close', () => state.trigger?.focus());
  $('#settings-dialog').addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && !event.target.matches('input, textarea'))
      $('.bt2 > span:last-child', $('#settings-dialog'))?.click();
  });
  $('#settings-content').addEventListener('keydown', async (event) => {
    if (state.page === 'rules' && event.key === 'Enter' && event.target.matches('[data-edit="new rule"]')) {
      event.preventDefault();
      $('#settings-diff').innerHTML = await fixture('diff');
      $('#settings-diff').hidden = false;
      $$('.dl9.ad', $('#settings-diff')).forEach((node) => {
        const number = $('u', node)?.outerHTML || '';
        node.innerHTML = number;
        node.append(document.createTextNode('+ ' + event.target.value));
      });
      $('.dft9 .b8').tabIndex = 0;
      $('.dft9 .b8').setAttribute('role', 'button');
      $('.dft9 .b8').focus();
    }
  });
}
