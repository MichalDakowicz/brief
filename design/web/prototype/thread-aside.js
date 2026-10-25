import { state, icon, html, subscribe, announce, boundary, toast, fullMotion } from './brief-state.js';
import { thread, change, history } from './thread-state.js';
export function initThreadAside() {
  const aside = document.querySelector('.brief-aside');
  const cards = [...aside.querySelectorAll('.lkc,.rp2')];
  const docs = document.createElement('div');
  docs.id = 'thread-docs';
  cards[0].before(docs);
  cards.forEach((card) => card.remove());
  const attach = aside.querySelector('.att');
  attach.removeAttribute('data-boundary');
  const attachBox = document.createElement('div');
  attachBox.className = 'attach-box';
  attachBox.hidden = true;
  attachBox.innerHTML =
    '<input id="doc-entry" aria-label="Attach link or repository path" placeholder="a link, or a path in MichalDakowicz/brief"><p id="doc-preview"></p><p class="thread-hint">a link, or a path in MichalDakowicz/brief · or drop a link from another tab</p>';
  attach.after(attachBox);
  const input = attachBox.querySelector('input');
  const historyButton = aside.querySelector('.aside-label');
  historyButton.removeAttribute('data-boundary');
  historyButton.setAttribute('aria-expanded', 'false');
  historyButton.setAttribute('aria-controls', 'thread-history');
  const rail = document.createElement('div');
  rail.id = 'thread-history';
  rail.hidden = true;
  historyButton.after(rail);
  const related = [...aside.children].slice([...aside.children].indexOf(rail) + 1);
  function render() {
    aside.querySelector('.sl:first-child .r').textContent = thread.docs.length;
    docs.innerHTML = thread.docs
      .map(
        (doc) =>
          `<div class="thread-doc ${doc.kind === 'repo' ? 'rp2' : 'lkc'}" data-doc="${doc.id}" tabindex="0" role="group" aria-label="${html(doc.title)}"><span class="fav">${icon(doc.kind === 'repo' ? 'branch' : 'link', 20)}</span><span class="doc-copy"><b>${html(doc.title)}</b><span class="site">${html(doc.site)}</span>${doc.description ? `<span class="ds">${html(doc.description)}</span>` : ''}</span><div class="doc-tools">${[
            ['open', 'ext'],
            ['beside', 'v-board'],
            ['copy', 'copyi'],
            ['detach', 'x'],
          ]
            .map(
              ([action, image]) =>
                `<button data-doc-action="${action}" aria-label="${action === 'open' ? 'Open' : action === 'beside' ? 'Open beside' : action === 'copy' ? 'Copy' : 'Detach'} ${html(doc.title)}" title="${action === 'open' && doc.kind === 'repo' ? 'open on michu-pc · enter' : action}">${icon(image, 14)}</button>`,
            )
            .join('')}</div></div>`,
      )
      .join('');
    const entries = [...history, ...state.history.map((text) => ['11:41', 'edited · was', text])];
    historyButton.innerHTML =
      icon('hist', 15) +
      'history<span class="r" id="brief-history-count">' +
      entries.length +
      (thread.historyOpen ? ' · today' : ' · last 11:20') +
      '</span>' +
      icon(thread.historyOpen ? 'chevd' : 'chev', 13);
    historyButton.setAttribute('aria-expanded', thread.historyOpen);
    rail.hidden = !thread.historyOpen;
    rail.innerHTML = entries
      .map(
        ([time, text, old, tone]) =>
          `<div class="history-event" data-tone="${tone || 'neutral'}"><time>${time}</time><span>${html(text)}${old ? ` <s>${html(old)}</s>` : ''}</span></div>`,
      )
      .join('');
    related.forEach((node) => (node.hidden = thread.historyOpen));
  }
  function toggleHistory() {
    change({ historyOpen: !thread.historyOpen });
    if (thread.historyOpen && fullMotion())
      rail.animate(
        [
          { opacity: 0, transform: 'translateY(-6px)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 200, easing: 'ease-out' },
      );
  }
  function describe(value) {
    const ref = value.trim();
    if (!ref) return null;
    if (/^(https?:\/\/|[\w.-]+\.[a-z]{2,}\/)/i.test(ref)) {
      try {
        const url = new URL(/^https?:\/\//i.test(ref) ? ref : 'https://' + ref);
        if (!['https:', 'http:'].includes(url.protocol)) return null;
        const known = url.hostname === 'auth0.com' && url.pathname.includes('redirect-loops');
        return {
          kind: 'link',
          ref: url.href,
          site: url.hostname,
          title: known
            ? 'Redirect loops in OAuth callbacks'
            : url.hostname + (url.pathname === '/' ? '' : url.pathname),
          ...(known
            ? {
                description:
                  'why a session check that runs twice sends the browser back to the provider, and the one-line fix.',
              }
            : {}),
        };
      } catch {
        return null;
      }
    }
    if (/^[\w./@ -]+\.[\w]+$/.test(ref))
      return { kind: 'repo', ref, title: ref, site: 'MichalDakowicz/brief · main' };
    return null;
  }
  function start() {
    attach.hidden = true;
    attachBox.hidden = false;
    input.focus();
  }
  function stop() {
    attach.hidden = false;
    attachBox.hidden = true;
    input.value = '';
    input.oninput();
    attach.focus();
  }
  function add(value) {
    const doc = describe(value);
    if (!doc) {
      announce('paste a link or repository path');
      return;
    }
    const before = [...thread.docs];
    change({ docs: [...thread.docs, { ...doc, id: crypto.randomUUID() }] });
    stop();
    toast('doc attached', () => change({ docs: before }));
  }
  input.oninput = () => {
    const doc = describe(input.value);
    attachBox.querySelector('#doc-preview').textContent = doc ? 'enter reads as: ' + doc.title : '';
  };
  input.onkeydown = (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      add(input.value);
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      stop();
    }
  };
  attach.onclick = start;
  historyButton.onclick = toggleHistory;
  async function act(doc, action) {
    if (action === 'detach') {
      const before = [...thread.docs];
      change({ docs: thread.docs.filter((item) => item.id !== doc.id) });
      toast('doc detached', () => change({ docs: before }));
    } else if (action === 'copy') {
      try {
        await navigator.clipboard.writeText(doc.ref);
        toast('doc copied');
      } catch {
        announce('clipboard unavailable');
      }
    } else
      boundary(doc.kind === 'repo' ? 'open path on michu-pc' : 'open attached link', {
        ref: doc.ref,
        beside: action === 'beside',
      });
  }
  docs.onclick = (event) => {
    const card = event.target.closest('[data-doc]');
    if (!card) return;
    const doc = thread.docs.find((item) => item.id === card.dataset.doc);
    void act(
      doc,
      event.target.closest('[data-doc-action]')?.dataset.docAction ||
        (event.ctrlKey || event.metaKey ? 'beside' : 'open'),
    );
  };
  docs.onkeydown = (event) => {
    if (event.key !== 'Enter' || event.target.closest('button')) return;
    const card = event.target.closest('[data-doc]');
    if (!card) return;
    event.preventDefault();
    event.stopPropagation();
    void act(
      thread.docs.find((item) => item.id === card.dataset.doc),
      event.ctrlKey || event.metaKey ? 'beside' : 'open',
    );
  };
  aside.addEventListener('dragover', (event) => {
    if ([...event.dataTransfer.types].includes('text/uri-list')) {
      event.preventDefault();
      event.stopPropagation();
      attach.classList.add('link-over');
    }
  });
  aside.addEventListener('dragleave', () => attach.classList.remove('link-over'));
  aside.addEventListener('drop', (event) => {
    const value = event.dataTransfer
      .getData('text/uri-list')
      .split('\n')
      .find((line) => !line.startsWith('#'));
    if (value) {
      event.preventDefault();
      event.stopPropagation();
      attach.classList.remove('link-over');
      add(value);
    }
  });
  document.addEventListener('keydown', (event) => {
    if (
      event.target.closest('input,textarea,select,[contenteditable]') ||
      document.querySelector('dialog[open]') ||
      !document.querySelector('#brief-popover').hidden
    )
      return;
    if (!event.ctrlKey && !event.metaKey && event.key.toLowerCase() === 'h') {
      event.preventDefault();
      toggleHistory();
      historyButton.focus();
    }
  });
  subscribe(render);
  render();
}
