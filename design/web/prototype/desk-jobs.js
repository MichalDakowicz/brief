import { state, jobs, commands, change, emit, html, icon, failedLog, copy, announce, boundary } from './desk-state.js';
const passedLog =
  '› vitest run\n✓ session › refreshes once 12 ms\n✓ session › keeps the cookie 8 ms\n✓ auth › callback redirects once\n42 passed · 1 skipped';
const logFor = (job) =>
  job.result === 'failed'
    ? failedLog
    : job.result === 'running'
      ? '› vitest run\n✓ auth.spec.ts · 18 passed'
      : passedLog;
export function initDeskJobs(ui) {
  const pane = document.querySelector('#desk-detail');
  let current,
    lastName = 'test';
  function run(name, args = '') {
    lastName = name;
    const job = {
      id: Date.now(),
      name,
      project: state.project,
      result: state.mode === 'offline' ? 'queued' : 'running',
      meta: state.mode === 'offline' ? 'waits until michu-pc is back' : 'running · 40s',
      time: state.mode === 'offline' ? 'queued' : 'now',
      args,
    };
    jobs.unshift(job);
    change();
    document.querySelector(`[data-command="${name}"]`)?.focus({ preventScroll: true });
    announce(
      state.mode === 'offline' ? 'job queued until michu-pc is back' : '$' + name + ' running · local simulation',
    );
  }
  document.addEventListener('desk:run', (e) => run(e.detail.name));
  document.addEventListener('desk:arguments', ({ detail: { name, anchor } }) => {
    const command = commands.find((c) => c[0] === name)?.[2] || '$' + name;
    ui.argumentsForm(anchor, `run $${name} in ${state.project} with`, command, (value) => run(name, value));
  });
  function output(job, receipt = job.receipt) {
    current = job;
    change({ view: 'output', split: true });
    pane.hidden = false;
    pane.innerHTML = `<header class="detail-head"><div><b>$${job.name} · ${receipt ? 'receipt' : job.project}</b><em>michu-pc · ${job.time} · ${job.name === 'deploy' ? 'vercel deploy --prod' : 'pnpm vitest run'}</em></div><button class="icon-button" data-close aria-label="Close output">${icon('x', 16)}</button></header>${
      receipt
        ? `<div class="job-receipt"><p>build <span>48 s</span></p><p>upload 214 files <span>22 s</span></p><p class="lime">live at brief.app <span>1 s</span></p><hr><p>commit 4f2a9c1 · fix/redirect</p><p>preview brief-4f2a.vercel.app</p><p>started by you · from desk</p><p class="desk-note">a receipt is what the deploy did, step by step, kept on michu-pc. it stays after the job is cleared.</p><button class="desk-button" data-live>open brief.app ${icon('ext', 13)}</button><button class="desk-button" data-full-log>the full log</button></div>`
        : `<div class="log-counts"><span class="lime">${job.result === 'failed' ? '41' : '42'} passed</span>${job.result === 'failed' ? '<span class="rose">1 failed</span>' : ''}<span>1 skipped</span></div><div class="job-log" role="region" aria-label="Job output">${(job.result ===
          'failed'
            ? failedLog
            : job.result === 'running'
              ? '› vitest run\n✓ auth.spec.ts · 18 passed'
              : '› vitest run\n✓ session › refreshes once 12 ms\n✓ session › keeps the cookie 8 ms\n✓ auth › callback redirects once\n42 passed · 1 skipped'
          )
            .split('\n')
            .map(
              (line, i) =>
                `<div class="${line.includes('✕') || line.includes('expected') ? 'rose' : line.startsWith('✓') ? 'lime' : ''}"><span>${i + 1}</span>${html(line)}</div>`,
            )
            .join('')}</div>`
    }<footer class="detail-foot"><button class="desk-button" data-ask>ask claude about it<kbd>shift a</kbd></button><button class="desk-button" data-rerun>run again<kbd>r</kbd></button><em>kept on michu-pc</em></footer>`;
    pane.querySelector('[data-close]').onclick = () => change({ view: 'desk', split: false });
    pane.querySelector('[data-rerun]').onclick = () => run(job.name, job.args);
    pane.querySelector('[data-ask]').onclick = () => emit('ask-job', { job });
    pane.querySelector('[data-live]')?.addEventListener('click', () => boundary('open live site · brief.app'));
    pane.querySelector('[data-full-log]')?.addEventListener('click', () => output(job, false));
  }
  document.addEventListener('desk:output', (e) => output(e.detail.job));
  document.addEventListener('desk:command-menu', ({ detail: { name, anchor } }) => {
    const command = commands.find((c) => c[0] === name)?.[2] || '$' + name;
    ui.menu(anchor, `$${name} · ${command} · ~/dev/${state.project}`, [
      ['run', () => run(name), 'play'],
      ['run with arguments…', () => emit('arguments', { name, anchor }), 'term'],
      [
        'the last output',
        () => {
          const job = jobs.find((j) => j.name === name);
          if (job) output(job);
        },
        'file',
      ],
      ['copy the command', () => copy(command), 'copyi'],
      [`edit ${state.project}’s commands`, () => boundary('edit project commands · W304'), 'pencil'],
    ]);
  });
  document.addEventListener('desk:job-menu', ({ detail: { job, anchor } }) =>
    ui.menu(anchor, `$${job.name} · ${job.meta}`, [
      ['output', () => output(job), 'term'],
      ['output beside', () => output(job), 'v-board'],
      ['run again', () => run(job.name, job.args), 'rebuild'],
      ['copy the log', () => copy(logFor(job)), 'copyi'],
      ['ask claude about it', () => emit('ask-job', { job }), 'chats'],
      [
        'clear from jobs',
        () => {
          if (['running', 'queued'].includes(job.result)) return;
          const i = jobs.indexOf(job);
          if (i >= 0) jobs.splice(i, 1);
          change();
        },
        'bin',
      ],
    ]),
  );
  document.addEventListener('desk:ask-job', ({ detail: { job } }) => {
    sessionStorage.setItem(
      'brief.prototype.job-context',
      JSON.stringify({
        name: job.name,
        project: job.project,
        log: logFor(job),
        summary: job.meta,
        lines: logFor(job).split('\n').length,
      }),
    );
    location.href = 'W701-chats.html?fromJob=1';
  });
  document.addEventListener('desk:finish', ({ detail: { failed } }) => {
    const job = jobs.find((j) => j.result === 'running');
    if (!job) return;
    job.result = failed ? 'failed' : 'passed';
    job.meta = failed ? '1 failed · auth › callback redirects once' : '42 passed · 1 skipped';
    job.time = '1m · 12:21';
    change();
    if (current === job) output(job);
  });
  document.addEventListener('keydown', (e) => {
    if (e.target.matches('input,textarea') || document.querySelector('dialog[open]')) return;
    if (e.key === 'r') {
      e.preventDefault();
      run(lastName);
    }
    if (e.shiftKey && e.key.toLowerCase() === 'a' && state.view === 'output') {
      e.preventDefault();
      emit('ask-job', { job: current });
    }
  });
  return { run, output };
}
