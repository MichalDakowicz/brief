import { $, $$, text, state, names, open, fixture, announce, toast, boundary } from './settings-app.js';
import { enhance, button, remember } from './settings-controls.js';

export async function showDialog(html) {
  const dialog = $('#settings-dialog');
  state.trigger = document.activeElement;
  dialog.innerHTML = html;
  enhance(dialog);
  dialog.showModal();
  const content = $('.dlg', dialog);
  dialog.style.width = content?.style.width || (content?.classList.contains('payload') ? '640px' : '420px');
  if (content) content.removeAttribute('style');
  $$('.bt2 > span', dialog).forEach((node) =>
    button(node, () => {
      if (text(node).startsWith('use mine')) toast('project follows your settings again');
      else if (text(node).startsWith('done')) {
        const choices = $$('.sg9', dialog).map((group) =>
          [...group.children].findIndex((node) => node.classList.contains('on')),
        );
        localStorage.setItem(`brief-prototype-project-${state.page}`, JSON.stringify(choices));
        toast('solar settings saved locally');
      }
      dialog.close();
    }),
  );
}
async function projectDialog(page) {
  await showDialog(await fixture(`project-${page}`));
  let choices;
  try {
    choices = JSON.parse(localStorage.getItem(`brief-prototype-project-${page}`));
  } catch {
    choices = null;
  }
  if (choices)
    $$('.sg9', $('#settings-dialog')).forEach((group, i) => {
      [...group.children].forEach((node, j) => {
        node.classList.toggle('on', j === choices[i]);
        node.setAttribute('aria-checked', j === choices[i]);
      });
    });
  const reset = $('.bt2 > span', $('#settings-dialog'));
  reset.addEventListener('click', () => localStorage.removeItem(`brief-prototype-project-${page}`));
}
async function confirm(title, description, action, callback) {
  await showDialog(
    `<div class="dlg"><b></b><span class="s"></span><div class="bt2"><span class="keep">keep<span class="kbs">esc</span></span><span class="danger"></span></div></div>`,
  );
  const dialog = $('#settings-dialog');
  $('.dlg > b', dialog).textContent = title;
  $('.s', dialog).textContent = description;
  $('.danger', dialog).textContent = action;
  $('.keep', dialog).focus();
  $('.danger', dialog).onclick = () => {
    callback();
    dialog.close();
  };
}
function exportFixture(format) {
  const body =
    format === 'json'
      ? JSON.stringify(
          {
            prototype: true,
            projects: [
              {
                name: 'brief',
                briefs: [
                  {
                    title: 'fix the redirect loop',
                    kind: 'glitch',
                    state: 'back',
                    lines: ['it loops only on web. check the session refresh.'],
                    debrief: 'the guard skips its refresh on the callback now.',
                  },
                ],
              },
            ],
          },
          null,
          2,
        )
      : '# brief\n\n## fix the redirect loop\n\n- kind: glitch\n- state: back\n\nit loops only on web. check the session refresh.\n\n### debrief\n\nthe guard skips its refresh on the callback now.\n';
  const url = URL.createObjectURL(
    new Blob([body], { type: format === 'json' ? 'application/json' : 'text/markdown' }),
  );
  const link = document.createElement('a');
  link.href = url;
  link.download = `brief-prototype.${format === 'json' ? 'json' : 'md'}`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast('sample export downloaded');
}
export async function mint() {
  const name = $('[data-edit="token name"]')?.value.trim();
  if (!name) {
    $('[data-edit="token name"]')?.focus();
    return;
  }
  await open('agents', 'token');
  const label = $$('.gh9').find((node) => text(node).includes('fresh token'));
  if (label) label.textContent = `a fresh token · ${name}`;
  toast('sample token minted · local simulation');
}
export async function action(target) {
  const label = text(target).replace(/\s+/g, ' '),
    row = target.closest('.r9');
  if (target.closest('.so9'))
    return confirm(
      'sign out?',
      'every brief stays in your account. sign back in with google, github or email any time. the phone and michu-pc stay signed in.',
      'sign out',
      () => toast('signed out · local simulation'),
    );
  if (label === 'set') {
    await open('account', 'password');
    const input = $('.fl9w input');
    input.type = 'password';
    input.value = '';
    input.setAttribute('aria-label', 'Prototype password');
    input.focus();
    return;
  }
  if (label.startsWith('set the password')) {
    const input = $('.fl9w input');
    if (input.value.length < 6) {
      input.setCustomValidity('six characters or more');
      input.reportValidity();
      return;
    }
    input.value = '';
    await open('account');
    toast('password set · local simulation');
    return;
  }
  if (label.startsWith('cancel')) return open('account');
  if (label.startsWith('mint a token')) return mint();
  if (label === 'revoke')
    return confirm(
      `revoke ${text($('.rt9 b', row))}?`,
      'the agent using it will need a new token.',
      'revoke',
      () => {
        row.remove();
        toast('sample token revoked');
      },
    );
  if (label === 'sign out')
    return confirm('sign out this device?', 'every brief stays in your account.', 'sign out', () => {
      row.remove();
      toast('sample session signed out');
    });
  if (label === 'markdown' || label === 'json') return exportFixture(label);
  if (label === 'link') {
    toast('github linked · local simulation');
    return;
  }
  if (label.includes('asks its own way')) return projectDialog('questions');
  if (label.includes('names its own way')) return projectDialog('branches');
  if (label === 'a digest' || target.closest('.cr9'))
    return open(state.page === 'digest' ? 'notifications' : 'digest');
  if (state.page === 'rules' && row?.closest('.g9')?.querySelector('.gh9')?.textContent.includes('recipes')) {
    if (text($('.rt9 b', row)) !== 'glitch') return boundary(`recipe · ${text($('.rt9 b', row))}`);
    return open('recipe');
  }
  if (label.includes('pair another pc') || label.includes('pair with your pc')) {
    location.href = 'W803-pairing.html';
    return;
  }
  if (label.includes('open the desk')) {
    location.href = 'W801-desk.html';
    return;
  }
  if (label.startsWith('forget michu-pc'))
    return confirm('forget michu-pc?', 'it leaves your account on every device', 'forget', () => {
      row.remove();
      toast('PC forgotten · local simulation');
    });
  if (label.includes('see what it sends')) {
    await showDialog(
      `<div class="dlg payload">${await fixture('payload')}<div class="bt2"><span>back<span class="kbs">esc</span></span></div></div>`,
    );
    return;
  }
  if (label.includes('see what they look like')) {
    await showDialog(
      `<div class="dlg">${await fixture('banners')}<div class="bt2"><span>back<span class="kbs">esc</span></span></div></div>`,
    );
    return;
  }
  if (label === 'replace') {
    const field = $('.kf9');
    field.replaceChildren();
    const input = document.createElement('input');
    input.type = 'password';
    input.className = 'settings-input';
    input.placeholder = 'paste your anthropic key · sk-ant-…';
    input.setAttribute('aria-label', 'Prototype API key');
    const test = document.createElement('button');
    test.textContent = 'test';
    field.append(input, test);
    input.focus();
    test.onclick = () => {
      input.value = '';
      open('digest', $('#settings-simulation').value === 'refused' ? 'digest-refused' : 'digest-api');
      toast('sample API check complete · no request sent');
    };
    return;
  }
  if (label === 'copy' || label.startsWith('copy ')) {
    const value =
      target.closest('.cl9')?.querySelector('.cm9')?.textContent ||
      $('.tok9')?.textContent ||
      'brf_9f2c41d7e0a85b3c66f1e2d94a07c5b8';
    await navigator.clipboard.writeText(value);
    toast('copied · sample only');
    return;
  }
  if (label.includes('write to 6 files')) {
    const rule = $('[data-edit="new rule"]')?.value;
    $('#settings-diff').hidden = true;
    toast('rule applied to local fixture · no files written');
    if (rule) {
      const node = document.createElement('div');
      node.className = 'r9 ni';
      node.textContent = rule;
      $('.g9:last-child').prepend(node);
    }
    return;
  }
  if (label.startsWith('back') && target.closest('#settings-diff')) {
    $('#settings-diff').hidden = true;
    return;
  }
  if (label === '+') return chooseCommand(target);
  if (label === 'reload') {
    location.reload();
    return;
  }
  boundary(label);
}
async function chooseCommand(target) {
  const section = target.closest('.g9, .rl9');
  const commands =
    state.page === 'recipe' && text(section).startsWith('loads')
      ? ['/debug', '@src/routes']
      : ['$test', '$lint', 'typecheck'];
  const menu = document.createElement('div');
  menu.className = 'piece-menu';
  commands.forEach((command) => {
    const item = document.createElement('button');
    item.textContent = command;
    item.onclick = () => {
      const token = document.createElement('span');
      token.className = 'tk9';
      token.textContent = command;
      target.before(token);
      menu.remove();
      remember(state.page);
    };
    menu.append(item);
  });
  target.after(menu);
}
export async function simulate(value) {
  state.simulation = value;
  $('#settings-offline').hidden = value !== 'offline';
  const dot = $('.sl9w .lg9 .dt');
  dot?.classList.toggle('off', value === 'offline');
  const status = $('.sl9w .lg9 em');
  if (status) status.textContent = value === 'offline' ? 'offline' : 'online';
  if (value === 'blocked') await open('notifications', 'blocked');
  else if (value === 'failed') await open('finishing', 'finishing-failed');
  else if (value === 'unpaired') await open('night', 'night-unpaired');
  else if (value === 'refused') await open('digest', 'digest-refused');
  else if (value === 'api') await open('digest', 'digest-api');
  else if (value === 'update') {
    $('.abt9').replaceChildren(document.createTextNode('1.4.1 is ready '));
    const reload = document.createElement('span');
    reload.className = 'lp9';
    reload.textContent = 'reload';
    $('.abt9').append(reload);
  } else if (value === 'online' && ['blocked', 'night-unpaired', 'finishing-failed'].includes(state.variant))
    await open(state.page);
  if (value === 'offline') toast('changes wait for michu-pc · local simulation');
}
