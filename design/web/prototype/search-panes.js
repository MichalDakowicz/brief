import { $, $$, state, fragment, results, boundary, rememberRecent } from './search-model.js';

export function showPane(record, beside = false, push = true) {
  if (!record) return;
  rememberRecent();
  if (beside && innerWidth < 1024) return boundary('open beside', { title: record.title });
  const host = $('#search-pane');
  host.replaceChildren(fragment('beside'));
  host.hidden = false;
  const pane = $('.pn', host);
  pane.removeAttribute('style');
  $('.ph1 .tab > span:not(.lk):not(.x)', pane).textContent = record.title;
  if (record.title !== 'fix the redirect loop after google sign-in') {
    const content = $('.bd', pane);
    content.replaceChildren();
    const template = document.createElement('template');
    template.innerHTML = record.html;
    content.append(template.content);
    boundary('open result', { title: record.title, type: record.type, beside });
  }
  state.beside = record.id;
  document.body.classList.toggle('search-split', beside);
  document.body.classList.toggle('search-open', !beside);
  $('#search-footer').replaceChildren(fragment(beside ? 'footer-split' : 'footer'));
  $$('.ph1 .x, .ph1 .tools > span', pane).forEach((node) => {
    node.tabIndex = 0;
    node.setAttribute('role', 'button');
    const label = node.getAttribute('aria-label') || 'close result';
    if (label === 'follow') node.classList.toggle('on', state.follow);
    node.setAttribute('aria-label', label);
    node.onclick = () => {
      if (label === 'follow') {
        state.follow = !state.follow;
        node.classList.toggle('on', state.follow);
      } else if (label === 'swap') document.body.classList.toggle('search-swap');
      else closePane();
    };
  });
  if (!beside && push) {
    history.replaceState({ scroll: $('#search-results').scrollTop }, '', location.href);
    const params = new URLSearchParams(location.search);
    params.set('open', record.id);
    history.pushState({ scroll: $('#search-results').scrollTop }, '', `?${params}`);
  }
}
export function closePane(navigate = true) {
  $('#search-pane').hidden = true;
  state.beside = null;
  document.body.classList.remove('search-split', 'search-open', 'search-swap');
  $('#search-footer').replaceChildren(fragment('footer'));
  if (navigate && new URLSearchParams(location.search).has('open')) {
    history.back();
    return;
  }
  $('#search-query').focus();
}
export function followRing() {
  if (state.follow && state.beside && document.body.classList.contains('search-split'))
    showPane(results()[state.ring], true);
}
export function wirePanes() {
  document.addEventListener('search:open', (event) => showPane(event.detail.record, event.detail.beside));
}
