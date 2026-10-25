import { state, change, emit, html, icon, announce } from './chats-state.js';
export function initChatsRace() {
  const panel = document.querySelector('#race-panel');
  let undo;
  document.addEventListener('chats:race', () => {
    document.querySelector('#new-panel').hidden = true;
    document.querySelector('#chat-frame').hidden = true;
    document.querySelector('#saved-panel').hidden = true;
    panel.hidden = false;
    panel.innerHTML = ['claude', 'codex']
      .map(
        (agent, i) =>
          `<section><header><h2>a race · ${agent}</h2><p>brief · ${agent} · race/${agent} · done</p></header><div class="race-body"><div class="me">it loops only on web. check the session refresh.</div><p>${i ? 'The guard refreshes before the cookie lands; I moved the refresh behind <code>isCallback</code>.' : 'Found it. The callback checks the session <b>twice</b>.'}</p><pre>// the guard ran this a second time, before the cookie was set\n<span>- if (!session) await refreshSession()</span>\n<em>+ if (!session &amp;&amp; !isCallback) await refreshSession()</em></pre></div><footer><span>${agent}<em>${i ? '2 files · 1 failing' : '3 files · tests pass'}</em></span><button data-keep-race="${agent}" class="primary">keep ${agent}’s ${i ? '' : '<kbd>ctrl enter</kbd>'}</button></footer></section>`,
      )
      .join('');
    panel.querySelectorAll('[data-keep-race]').forEach((b) => (b.onclick = () => keep(b.dataset.keepRace)));
  });
  function keep(agent) {
    const other = agent === 'claude' ? 'codex' : 'claude';
    panel.innerHTML = `<section class="kept-race"><h2>fix the redirect loop</h2><p>brief · ${agent} · michu-pc · kept from a race</p><p>you kept ${agent}’s run · ${other}’s chat is archived, its worktree removed</p><p class="lime">${agent} merging race/${agent} into fix/redirect</p></section>`;
    const toast = document.querySelector('#chats-toast');
    toast.hidden = false;
    toast.innerHTML = `${other}’s chat archived · its worktree goes <button>undo <kbd>ctrl z</kbd></button>`;
    undo = () => {
      toast.hidden = true;
      emit('race');
      undo = null;
    };
    toast.querySelector('button').onclick = () => undo?.();
    announce('race kept · local prototype');
  }
  panel.onkeydown = (e) => {
    if (e.ctrlKey && e.key === 'Enter') {
      e.preventDefault();
      keep('claude');
    }
  };
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey && e.key.toLowerCase() === 'z' && undo && !e.target.matches('input,textarea')) {
      e.preventDefault();
      undo();
    }
  });
}
