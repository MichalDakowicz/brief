import {
  chat,
  initialMessage,
  replyText,
  codeText,
  html,
  icon,
  update,
  subscribe,
  boundary,
  copy,
} from './chat-state.js';
export function initChatStream(dialogs) {
  const stream = document.querySelector('#chat-log'),
    scroller = document.querySelector('#chat-scroll');
  let atBottom = true;
  scroller.onscroll = () => {
    atBottom = scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight < 40;
  };
  function userMessage(text, first = false) {
    const attachments = typeof text === 'object' ? text.attachments : [];
    text = typeof text === 'object' ? text.text : text;
    return `<article class="user-turn"><div class="me">${first ? `<button class="attached-brief" data-attached-brief>${icon('k-glitch', 14)}fix the redirect loop</button>` : ''}${attachments.length ? `<div class="sent-attachments">${attachments.map((file) => (file.url ? `<img src="${file.url}" alt="${html(file.name)}">` : `<span>${html(file.name)}</span>`)).join('')}</div>` : ''}<span>${html(text).replace(/\n/g, '<br>')}</span></div><div class="message-actions user-actions"><button data-message-copy>${icon('copyi', 14)}copy</button>${first ? `<button data-edit-from>${icon('pencil', 14)}edit from here</button><button data-message-more aria-label="More message actions">${icon('more', 14)}</button>` : ''}</div></article>`;
  }
  function render() {
    const keepFocus = document.activeElement.closest('[data-step]')?.dataset.step;
    const checkpoint = chat.mode === 'checkpoint';
    stream.innerHTML =
      userMessage(chat.message, true) +
      (chat.showReply
        ? `
      <section class="steps"><button id="chat-steps-toggle" aria-expanded="${chat.steps}">${icon(chat.steps ? 'chevd' : 'chev', 12)}${checkpoint ? '3 steps · edited 2 files' : '5 steps · read 3 files · searched brief'}</button>
        <div id="chat-steps" ${chat.steps ? '' : 'hidden'}>${['src/routes/auth.ts', 'src/lib/session.ts', 'src/app/callback.tsx'].map((path, i) => `<button class="step-row" data-step="${path}" title="open on michu-pc · enter">${icon('file', 14)}<span>read ${path}</span><span class="step-open">${icon('ext', 12)}open</span></button>`).join('')}<button class="step-row" data-search-brief>${icon('search', 14)}<span>brief · search “redirect”</span><span>2</span></button><button class="step-row" data-run-test>${icon('term', 14)}<span>ran npm test -- auth</span><span class="rose">1 failed</span></button></div>
      </section>
      ${chat.steps || checkpoint ? '' : `<button class="tool-result" data-search-brief>${icon('search', 14)}brief search<span>2 found · 0.4 s</span></button>`}
      <article class="assistant-turn"><div class="ai">${checkpoint ? 'Fixed: the callback checks the session once. Tests pass.' : 'Found it. The callback checks the session <b>twice</b>: once in <code>useSession</code> and again in the route guard. The second check runs before the cookie is set, so it sends you back to google.'}</div><div class="message-actions reply-actions"><button data-markdown>${icon('copyi', 14)}copy as markdown</button><button data-quote>${icon('reply', 14)}quote it</button></div></article>
      ${chat.steps || checkpoint || ['approval', 'question'].includes(chat.mode) ? '' : `<section class="code-block" aria-label="Code change in src/lib/session.ts"><header><span>src/lib/session.ts</span><div class="code-actions"><button data-code-copy>${icon('copyi', 12)}copy</button><button data-diff>${icon('v-board', 12)}the diff, beside</button></div></header><pre><span class="comment">// the guard ran this a second time, before the cookie was set</span><span class="deleted">- if (!session) await refreshSession()</span><span class="added">+ if (!session &amp;&amp; !isCallback) await refreshSession()</span></pre></section>`}
      ${checkpoint ? `<div class="checkpoint">turn 2 · checkpoint<button data-restore>${icon('restore', 13)}restore</button></div>${userMessage('also make the guard skip the callback route')}<div class="steps-label">2 steps · edited 1 file</div><div class="ai">Done. The guard now skips <code>/auth/callback</code>.</div>` : ''}
    `
        : '') +
      chat.extraMessages.map((text) => userMessage(text)).join('') +
      chat.records
        .map(
          (record) =>
            `<article class="settled-record ${record.type === 'waved' ? 'muted' : ''}"><span>${icon(record.type === 'waved' ? 'x' : 'check', 13)}${html(record.label)}</span>${record.question ? `<p>${html(record.question)}</p>` : ''}${record.content ? `<p>${html(record.content)}</p>` : ''}${record.note ? `<p>— ${html(record.note)}</p>` : ''}</article>`,
        )
        .join('') +
      `<div id="stream-run-state" class="run-state ${['approval', 'question'].includes(chat.mode) ? 'amber' : ''}">${chat.run === 'stopped' ? 'stopped by you · 10:42 · the files stay as they are' : chat.run === 'done' ? '' : ['approval', 'question'].includes(chat.mode) ? `${icon('fail', 13)}claude ${chat.mode === 'approval' ? 'wants to run a command · below' : 'asks you · it waits below, and in the inbox'}` : `${icon('arcs', 14)}<b>claude</b> ${chat.records.length ? 'keeping /auth/return behind a flag' : 'editing src/lib/session.ts'}`}</div>`;
    if (keepFocus) stream.querySelector(`[data-step="${keepFocus}"]`)?.focus({ preventScroll: true });
    if (atBottom) requestAnimationFrame(() => (scroller.scrollTop = scroller.scrollHeight));
  }
  stream.onclick = (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.id === 'chat-steps-toggle') update({ steps: !chat.steps });
    if (button.dataset.step) boundary('open file on michu-pc', { path: button.dataset.step });
    if (button.hasAttribute('data-message-copy'))
      void copy(button.closest('article').querySelector('.me>span').innerText);
    if (button.hasAttribute('data-edit-from')) dialogs.edit();
    if (button.hasAttribute('data-message-more')) boundary('message menu · W1201');
    if (button.hasAttribute('data-attached-brief')) boundary('open brief beside · W502');
    if (button.hasAttribute('data-markdown')) void copy(replyText + '\n\n```diff\n' + codeText + '\n```');
    if (button.hasAttribute('data-code-copy')) void copy(codeText);
    if (button.hasAttribute('data-diff')) boundary('open diff beside · W003', { path: 'src/lib/session.ts' });
    if (button.hasAttribute('data-quote')) {
      const field = document.querySelector('#chat-reply');
      field.value =
        replyText
          .split('\n')
          .map((line) => '> ' + line)
          .join('\n') + '\n\n';
      field.dispatchEvent(new Event('input'));
      field.focus();
    }
    if (button.hasAttribute('data-restore')) dialogs.restore();
    if (button.hasAttribute('data-search-brief')) boundary('brief search results · W1001');
    if (button.hasAttribute('data-run-test')) boundary('test step output');
  };
  subscribe(render);
  render();
}
