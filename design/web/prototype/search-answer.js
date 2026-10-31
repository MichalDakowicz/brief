import { $, $$, text, state, boundary, announce, rememberRecent, sets } from './search-model.js';
import { render } from './search-view.js';
import { capture } from './search-selection.js';

let answerTimer, streamTimer;
export function stopAnswer() {
  clearTimeout(answerTimer);
  clearInterval(streamTimer);
  state.mode = 'search';
  render();
  $('#search-query').focus();
}
export function ask({ throughKey = false } = {}) {
  clearTimeout(answerTimer);
  clearInterval(streamTimer);
  if (!state.query.trim()) return $('#search-query').focus();
  // Answer prose is the source fixture, never a response from a provider.
  if (!/redirect|callback|session/i.test(state.query)) {
    boundary('ask beyond source fixture', { query: state.query });
    return;
  }
  rememberRecent();
  state.mode = state.simulation === 'offline' && !throughKey ? 'offline' : 'reading';
  state.selected.clear();
  render();
  if (state.mode === 'offline') return;
  answerTimer = setTimeout(() => {
    state.mode = 'answer';
    render();
    const leaves = [];
    $$('.an10w > p').forEach((paragraph) => {
      const walker = document.createTreeWalker(paragraph, NodeFilter.SHOW_TEXT);
      while (walker.nextNode())
        leaves.push({ node: walker.currentNode, value: walker.currentNode.textContent });
    });
    leaves.forEach((item) => {
      item.node.textContent = '';
    });
    let index = 0,
      offset = 0;
    streamTimer = setInterval(() => {
      const item = leaves[index];
      if (!item || state.mode !== 'answer') {
        clearInterval(streamTimer);
        announce('answer ready · local simulation');
        return;
      }
      offset = Math.min(offset + 5, item.value.length);
      item.node.textContent = item.value.slice(0, offset);
      if (offset === item.value.length) {
        index++;
        offset = 0;
      }
    }, 16);
  }, 1200);
}
export function wireAnswers() {
  $('.ak10w').addEventListener('click', () => (state.mode === 'search' ? ask() : stopAnswer()));
  document.addEventListener('search:render', () => {
    const root = $('#search-results');
    if (state.mode === 'search') return;
    root.setAttribute('aria-live', 'polite');
    $$('.n10w', root).forEach((node) => node.classList.remove('on'));
    $$('.src10w .s', root).forEach((node, index) => {
      node.classList.remove('hv');
      node.setAttribute('role', 'link');
      node.tabIndex = 0;
      node.setAttribute('aria-label', `Source ${index + 1}: ${text(node)}`);
      function highlight(on) {
        $$('.n10w', root).forEach((number) =>
          number.classList.toggle('on', on && text(number) === String(index + 1)),
        );
      }
      node.onmouseenter = () => highlight(true);
      node.onmouseleave = () => highlight(false);
      node.onfocus = () => highlight(true);
      node.onblur = () => highlight(false);
      node.onclick = () => {
        const record =
          index === 0
            ? sets.get('redirect')[0]
            : index === 1
              ? sets.get('messages').find((row) => row.type === 'chats')
              : index === 2
                ? sets.get('messages').find((row) => row.type === 'debriefs')
                : sets.get('redirect')[1];
        document.dispatchEvent(new CustomEvent('search:open', { detail: { record, beside: false } }));
      };
      $$('.n10w', node).forEach((number) => {
        number.removeAttribute('role');
        number.removeAttribute('tabindex');
        number.removeAttribute('aria-label');
      });
    });
    $$('.an10w > p .n10w', root).forEach((node) => {
      node.setAttribute('role', 'link');
      node.tabIndex = 0;
      const index = +text(node);
      node.setAttribute('aria-label', `Source ${index}: ${text($$('.src10w .s')[index - 1])}`);
      node.onclick = () => $$('.src10w .s')[index - 1]?.click();
    });
    const follow = $('.fu10w', root);
    if (follow) {
      const input = document.createElement('input');
      input.placeholder = 'ask a follow-up…';
      input.setAttribute('aria-label', 'Ask a follow-up');
      follow.replaceChildren(input);
      input.onkeydown = (event) => {
        if (event.key === 'Enter' && input.value.trim()) {
          event.preventDefault();
          event.stopPropagation();
          boundary('ask follow-up', { question: input.value, context: state.query });
          announce('follow-up kept in local prototype');
        }
      };
    }
    $$('.an10w .bt10w, .rd10w .stop', root).forEach((node) => {
      node.onclick = async () => {
        const label = text(node);
        if (label.includes('copy')) {
          await navigator.clipboard.writeText(
            $$('.an10w > p')
              .map((p) => text(p))
              .join('\n\n'),
          );
          announce('answer copied');
        } else if (label.includes('keep it as a brief'))
          capture(
            $$('.an10w > p')
              .map((p) => text(p))
              .join('\n\n'),
          );
        else if (label.includes('ask through your key')) ask({ throughKey: true });
        else if (label.includes('rather search') || label.includes('stop')) stopAnswer();
        else if (label.includes('wait for michu-pc')) announce('waiting for PC · local simulation');
      };
    });
  });
}
