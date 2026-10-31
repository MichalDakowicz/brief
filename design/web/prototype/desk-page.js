import { initCommandTooltip } from './desk-tooltip.js';
import { state, jobs, folders, commands, change, listen, emit, html, icon, canLook, announce } from './desk-state.js';
export function initDeskPage(art) {
  const content = document.querySelector('#desk-content');
  initCommandTooltip(content);
  function render() {
    document.body.classList.toggle('desk-offline', state.mode === 'offline');
    document.querySelector('#desk-tab-title').textContent = state.paired ? 'desk · ' + state.pc : 'desk';
    if (!state.paired) {
      content.hidden = true;
      return;
    }
    content.hidden = false;
    const status =
      state.mode === 'offline'
        ? 'offline · seen 20m ago'
        : state.mode === 'away'
          ? 'online · over the internet'
          : state.mode === 'self'
            ? 'online · this computer'
            : 'online · same wi-fi · 192.168.1.20';
    const running = jobs.filter((job) => job.result === 'running').length;
    content.innerHTML = `<div class="desk-grid"><section class="desk-main"><header class="desk-head"><button id="desk-switch" aria-label="Switch pc"><i class="pc-dot ${state.mode === 'offline' ? 'offline' : ''}"></i><span>${html(state.pc)}</span>${icon('chevd', 15)}</button><button id="desk-pc-menu" class="icon-button" aria-label="PC menu">${icon('more', 18)}</button></header><div class="pc-card">${icon('desk', 28)}<div><p>${html(status)}</p><em>windows 11 · claude, codex, antigravity</em></div><button class="desk-button narrow-screen" data-watch>screen ${icon('ext', 13)}</button></div><div class="pc-slots"><span class="slot-bars" aria-hidden="true">${Array.from({ length: 4 }, (_, i) => `<i class="${state.mode !== 'offline' && i < Math.min(4, 2 + running) ? 'on' : ''}"></i>`).join('')}</span><span>${state.mode === 'offline' ? 0 : Math.min(4, 2 + running)} of 4 slots</span><button id="desk-figures" aria-expanded="${state.figures}">${icon('cpu', 13)}cpu &amp; memory ${icon(state.figures ? 'chevd' : 'chev', 12)}</button></div>${state.figures ? '<div class="pc-figures"><span>cpu<b>23%</b><i class="usage-bar"><i style="width:23%"></i></i></span><span>memory<b>11.4 / 32 GB</b><i class="usage-bar"><i style="width:36%"></i></i></span><span>gpu<b>8%</b><i class="usage-bar"><i style="width:8%"></i></i></span><span>disk<b>412 GB free</b><i class="usage-bar"><i style="width:58%"></i></i></span></div>' : ''}${state.mode === 'offline' ? '<p class="desk-note">commands and jobs wait until michu-pc is back</p>' : `<div class="desk-waiting">${icon('shield', 15)}<span>fix the redirect loop waits on you · wants to run a command</span><button class="desk-button" id="desk-answer">open <kbd>a</kbd></button></div>`}<section><h2>commands <span>${html(state.project)}</span></h2><div class="desk-projects">${['brief', 'solar', 'home server'].map((project) => `<button data-project="${project}" aria-pressed="${project === state.project}">${project === 'home server' ? icon('proj', 14) : `<i class="project-color" style="background:${project === 'brief' ? '#A3E635' : '#8B5CF6'}"></i>`}${project}</button>`).join('')}</div><div class="desk-tiles">${commands.map(([name, glyph, command]) => `<button class="command-tile ${jobs.some((job) => job.name === name && job.result === 'running') ? 'running' : ''} ${state.mode === 'offline' ? 'dimmed' : ''}" data-command="${name}" title="${html(command || '$' + name)} in ~/dev/${state.project} · click runs · shift click with arguments" aria-label="$${name} in ${state.project}${command ? ', ' + html(command) : ''}">${icon(glyph, 20)}<span>$${name}</span>${jobs.some((job) => job.name === name && job.result === 'running') ? '<em>40s</em>' : ''}</button>`).join('')}</div></section><section><h2>jobs <span>${jobs.length}</span></h2><div id="desk-jobs">${jobs.map((job) => `<div class="desk-job" data-job="${job.id}" tabindex="0" aria-label="$${job.name}, ${html(job.project)}, ${html(job.meta)}"><span class="${job.result === 'failed' ? 'rose' : job.result === 'running' ? 'lime' : ''}">${icon(job.result === 'failed' ? 'fail' : job.result === 'running' ? 'arcs' : job.result === 'queued' ? 'later' : 'check', 18)}</span><div><b>$${job.name}</b><em class="${job.result === 'failed' ? 'rose' : ''}">${html(job.project)} · ${html(job.meta)}</em>${job.result === 'running' ? '<em>› auth.spec.ts · ✓ 18 · ✕ 0</em>' : ''}</div><time>${html(job.time)}</time><div class="job-buttons"><button class="desk-button" data-output="${job.id}">${job.result === 'queued' ? 'cancel' : job.receipt ? 'receipt' : 'output'}</button>${job.result === 'running' ? `<button class="icon-button rose" data-stop-job="${job.id}" aria-label="Stop $${job.name}">${icon('stop', 13)}</button>` : ''}<button class="icon-button job-more" data-job-menu="${job.id}" aria-label="More for $${job.name}">${icon('more', 16)}</button></div></div>`).join('')}</div></section><section><h2>folders claude may use <span>${folders.length}</span></h2>${folders.map(([path, project]) => `<div class="folder-row">${icon('fopen', 18)}<span><b>${path}</b><em>${project} · trusted</em></span>${icon('shield', 15)}</div>`).join('')}<button class="desk-button" id="desk-trust">${icon('plus', 14)}trust another folder</button></section></section><aside class="desk-look"><h2>look at the pc <span>${state.mode === 'online' ? 'same wi-fi' : ''}</span></h2>${state.mode === 'offline' ? '<p class="desk-note">michu-pc is offline. its screen, pages and builds come back with it.</p>' : state.mode === 'away' ? '<p class="desk-note">on the same wi-fi as michu-pc you can watch its screen, open its local pages and get its builds. you’re reaching it over the internet now.</p>' : `${state.mode === 'self' ? '<p class="desk-note">you’re on michu-pc, so its screen is the one in front of you. local pages open as tabs here.</p>' : `<button class="screen-thumbnail" data-watch aria-label="Watch michu-pc screen"><span class="screen-art">${art}</span><span class="screen-fps"><i></i>4 fps · live</span><span class="watch-hover">watch <kbd>w</kbd></span></button>`}${[3000, 8081].map((port, i) => `<div class="look-row">${icon('p-globe', 17)}<span><b>localhost:${port}</b><em>${i ? 'expo · metro' : 'next dev · brief web'}</em></span><button class="desk-button" data-page="${port}">open</button></div>`).join('')}<h2>builds <span>1</span></h2><div class="look-row">${icon('box', 18)}<span><b>brief 1.4.0</b><em>apk · 38 MB · 2h ago</em></span><button class="desk-button" id="desk-build">${state.mode === 'self' ? 'show the file' : 'get'}</button></div>`}<p class="desk-caption">${html(state.pc)}</p></aside></div>`;
    content.querySelector('#desk-switch').onclick = (e) => emit('switch-pc', { anchor: e.currentTarget });
    content.querySelector('#desk-pc-menu').onclick = (e) => emit('pc-menu', { anchor: e.currentTarget });
    content.querySelector('#desk-figures').onclick = () => change({ figures: !state.figures });
    content
      .querySelectorAll('[data-project]')
      .forEach((button) => (button.onclick = () => change({ project: button.dataset.project })));
    content.querySelectorAll('[data-command]').forEach((button) => {
      button.onclick = (e) => emit(e.shiftKey ? 'arguments' : 'run', { name: button.dataset.command, anchor: button });
      button.oncontextmenu = (e) => {
        e.preventDefault();
        emit('command-menu', { name: button.dataset.command, anchor: button });
      };
    });
    content.querySelectorAll('[data-watch]').forEach(
      (button) =>
        (button.onclick = (e) => {
          if (canLook()) change({ view: 'screen', split: e.ctrlKey, chatBeside: e.ctrlKey, control: 'watching' });
          else announce('screen needs the same wi-fi');
        }),
    );
    content
      .querySelectorAll('[data-page]')
      .forEach((button) => (button.onclick = () => change({ view: 'page', port: button.dataset.page, split: true })));
    content.querySelector('#desk-build')?.addEventListener('click', () => emit('build'));
    content.querySelector('#desk-answer')?.addEventListener('click', () => emit('answer'));
    content.querySelector('#desk-trust').onclick = () => emit('trust-folder');
    content.querySelectorAll('[data-output]').forEach(
      (button) =>
        (button.onclick = () => {
          const job = jobs.find((job) => job.id === +button.dataset.output);
          if (job.result === 'queued') {
            jobs.splice(jobs.indexOf(job), 1);
            change();
          } else emit('output', { job });
        }),
    );
    content.querySelectorAll('[data-stop-job]').forEach(
      (button) =>
        (button.onclick = () => {
          const job = jobs.find((job) => job.id === +button.dataset.stopJob);
          job.result = 'stopped';
          job.meta = 'stopped by you';
          change();
        }),
    );
    content.querySelectorAll('[data-job]').forEach((row) => {
      row.oncontextmenu = (e) => {
        e.preventDefault();
        emit('job-menu', { job: jobs.find((job) => job.id === +row.dataset.job), anchor: row });
      };
      row.querySelector('[data-job-menu]').onclick = () =>
        emit('job-menu', { job: jobs.find((job) => job.id === +row.dataset.job), anchor: row });
    });
  }
  content.onkeydown = (e) => {
    if (e.target.matches('input,textarea')) return;
    const tile = e.target.closest('[data-command]'),
      job = e.target.closest('[data-job]');
    if (e.key === 'Enter' && e.ctrlKey && e.target.closest('[data-watch]')) {
      e.preventDefault();
      change({ view: 'screen', split: true, chatBeside: true, control: 'watching' });
      return;
    }
    if (tile && e.key === 'Enter' && e.shiftKey) {
      e.preventDefault();
      emit('arguments', { name: tile.dataset.command, anchor: tile });
    }
    if (job && e.key === 'Enter') {
      e.preventDefault();
      emit('output', { job: jobs.find((j) => j.id === +job.dataset.job) });
    }
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
      const items = [...content.querySelectorAll('[data-command],[data-job]')],
        i = items.indexOf(tile || job);
      if (i >= 0) {
        e.preventDefault();
        const step = e.key === 'ArrowDown' ? 6 : e.key === 'ArrowUp' ? -6 : e.key === 'ArrowLeft' ? -1 : 1;
        items[(i + step + items.length) % items.length].focus();
      }
    }
    if (job && e.key === 'Delete') {
      const found = jobs.find((j) => j.id === +job.dataset.job);
      if (!['running', 'queued'].includes(found.result)) {
        jobs.splice(jobs.indexOf(found), 1);
        change();
      }
    }
    if (job && e.shiftKey && e.key.toLowerCase() === 'a') {
      e.preventDefault();
      emit('ask-job', { job: jobs.find((j) => j.id === +job.dataset.job) });
    }
    if (e.shiftKey && e.key === 'F10' && (tile || job)) {
      e.preventDefault();
      emit(
        tile ? 'command-menu' : 'job-menu',
        tile
          ? { name: tile.dataset.command, anchor: tile }
          : { job: jobs.find((j) => j.id === +job.dataset.job), anchor: job },
      );
    }
  };
  listen(render);
  render();
}
