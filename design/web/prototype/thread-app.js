import { state, icon, update, subscribe, boundary, announce, toast, fullMotion } from './brief-state.js';
import { thread, change } from './thread-state.js';
import { initThreadLines } from './thread-lines.js';
import { initThreadAside } from './thread-aside.js';
import { initThreadQuestions } from './thread-questions.js';
export async function initBriefThread() {
  const markup = await (await fetch('thread-dialogs.html')).text();
  const template = document.createElement('template');
  template.innerHTML = markup;
  document.body.append(template.content);
  const content = document.querySelector('.brief-content');
  const questions = document.createElement('section');
  questions.id = 'thread-questions';
  questions.setAttribute('aria-label', 'Questions');
  const debrief = document.createElement('section');
  debrief.id = 'thread-debrief';
  debrief.setAttribute('aria-label', 'Debrief by claude');
  content.querySelector('#brief-lines').before(questions);
  content.append(debrief);
  debrief.innerHTML = `<h2 class="sl">debrief · claude<span class="r">back 5m ago</span></h2><div class="debrief-copy"><p><b>fixed:</b> the callback checks the session once, then redirects; the second check is gone.</p><p><b>changed:</b> <button data-path="src/routes/auth.ts">src/routes/auth.ts</button>, <button data-path="src/lib/session.ts">src/lib/session.ts</button></p><p><b>tested:</b> google sign-in on web and android, ten times each, no loop.</p><p><b>left:</b> the old /auth/return route behind a flag for a week, as you picked.</p></div>`;
  document
    .querySelector('.brief-simulation')
    .insertAdjacentHTML(
      'beforeend',
      '<label>questions <select id="question-state"><option value="waiting">waiting</option><option value="settled">settled</option><option value="none">none</option></select></label><label><input id="brief-gone" type="checkbox">gone elsewhere</label>',
    );
  const gone = document.createElement('section');
  gone.id = 'thread-gone';
  gone.hidden = true;
  gone.innerHTML = `${icon('bin', 26)}<h1>this brief is gone</h1><p>it was dropped on another device while it was open here</p><div><button data-gone-project>back to brief</button><button data-gone-dump>${icon('dump', 16)}open dump</button></div>`;
  document.querySelector('.brief-workspace').append(gone);
  initThreadLines();
  initThreadAside();
  initThreadQuestions();
  function render() {
    debrief.hidden = !['back', 'done'].includes(state.status);
    const layout = document.querySelector('.brief-layout');
    layout.hidden = thread.gone;
    gone.hidden = !thread.gone;
    document.querySelector('#brief-sim-state').value = state.status;
  }
  debrief.onclick = async (event) => {
    const button = event.target.closest('[data-path]');
    if (!button) return;
    if (event.ctrlKey || event.metaKey) {
      try {
        await navigator.clipboard.writeText(button.dataset.path);
        toast('path copied');
      } catch {
        announce('clipboard unavailable');
      }
    } else boundary('open path on michu-pc', { path: button.dataset.path });
  };
  debrief
    .querySelectorAll('[data-path]')
    .forEach((button) => (button.title = 'open on michu-pc · ctrl click copies'));
  document.addEventListener('prototype:navigate', (event) => {
    if (event.detail.action === 'read debrief · W502') {
      const scroller = document.querySelector('.brief-workspace');
      const start = scroller.scrollTop;
      const top = Math.max(
        0,
        Math.min(
          scroller.scrollHeight - scroller.clientHeight,
          start + debrief.getBoundingClientRect().top - scroller.getBoundingClientRect().top - 60,
        ),
      );
      if (fullMotion()) {
        const began = performance.now();
        const scroll = (now) => {
          const progress = Math.min(1, (now - began) / 300);
          scroller.scrollTop = start + (top - start) * (1 - (1 - progress) ** 3);
          if (progress < 1) requestAnimationFrame(scroll);
        };
        requestAnimationFrame(scroll);
      } else scroller.scrollTop = top;
      debrief.querySelector('.debrief-copy').classList.add('debrief-lit');
      setTimeout(() => debrief.querySelector('.debrief-copy').classList.remove('debrief-lit'), 1200);
    }
  });
  document.querySelector('#brief-gone').onchange = (event) => change({ gone: event.target.checked });
  gone.querySelector('[data-gone-project]').onclick = () => boundary('open project brief · W302');
  gone.querySelector('[data-gone-dump]').onclick = () => boundary('open dump · W201');
  subscribe(render);
  render();
}
