import { definitions, state, views, icon, tool } from './W003-model.js';
function figuresHtml() {
  const stats = [
    ['needs you', 1],
    ['on it', 2],
    ['back', 1],
    ['up next', 6],
    ['done', 12],
    ['parked', 2],
  ];
  const kinds = [
    ['glitch', 9],
    ['idea', 6],
    ['removal', 3],
    ['question', 3],
    ['research', 2],
    ['copy', 1],
  ];
  const desk = [
    ['rail-icons', 'worktree · 3 files changed'],
    ['localhost:3000', 'next dev · running'],
    ['brief web 1.4.0', 'shipped · 2 d ago'],
    ['$test', '42 passed · 12 m ago'],
    ['$deploy', 'waits for the redirect fix'],
  ];
  return `<aside class="figures" aria-label="Project figures"><div class="figure-edge" role="slider" tabindex="0" aria-label="Figures width" aria-valuemin="260" aria-valuemax="440" aria-valuenow="${state.figureWidth}"></div><div class="figure-head"><h2>figures</h2>${tool('figures', 'close the figures', 'x', 0)}</div><p class="meta">brief · 27</p><div class="section-label">where it stands</div><div class="stats">${stats.map(([label, n]) => `<div><strong>${n}</strong><span>${label}</span></div>`).join('')}</div><div class="section-label">by kind</div>${kinds.map(([label, n]) => `<div class="kind"><span>${label}</span><b>${n}</b></div>`).join('')}<div class="section-label">its desk · michu-pc</div>${desk.map(([title, meta]) => `<div class="desk-item"><b>${title}</b>${meta}</div>`).join('')}<output class="figure-width" hidden></output></aside>`;
}
function view(id) {
  if (views.has(id)) return views.get(id);
  const item = definitions[id];
  const element = document.createElement('div');
  element.className = `view ${item.kind}`;
  element.dataset.view = id;
  if (item.kind === 'project') {
    element.innerHTML = `<div class="project-layout"><section class="project-main"><div class="reading"><div class="project-head"><div><h1>brief</h1><p class="meta">MichalDakowicz/brief · ~/dev/brief</p></div>${tool('figures', 'figures', 'fig', 0)}</div>${['auth', 'redirect', 'rail'].map((key) => `<button class="pick" data-pick="${key}">${icon(definitions[key].icon, 18)}<span>${definitions[key].title}<span class="meta">${key === 'auth' ? 'needs you' : key === 'redirect' ? 'high · claude · 2m' : 'codex · 14m'}</span></span></button>`).join('')}</div></section>${figuresHtml()}</div>`;
  } else if (item.kind === 'chat') {
    element.innerHTML = `<div class="reading"><h1>${item.title}</h1><p class="meta">brief · ${id === 'rail-chat' ? 'codex' : 'claude'} · michu-pc</p></div><div class="draft"><label class="meta" for="draft-${id}">${item.title}</label><textarea id="draft-${id}" aria-label="Reply draft: ${item.title}" placeholder="reply to claude…"></textarea><span class="meta">full · opus 5.5 · high</span></div>`;
  } else if (item.kind === 'preview') {
    element.innerHTML =
      '<div class="reading"><p class="meta">localhost:3000 · via michu-pc</p><div class="preview-surface" aria-label="Preview surface"></div></div>';
  } else
    element.innerHTML = `<div class="reading"><h1>${id === 'redirect' ? 'fix the redirect loop after google sign-in' : item.title}</h1>${item.kind === 'brief' ? `<p class="meta">${id === 'auth' ? 'needs you' : 'on it'} · ${id === 'rail' ? 'idea' : 'glitch'} · brief</p>` : ''}</div>`;
  views.set(id, element);
  return element;
}
function empty(pane) {
  return `<div class="empty"><h2>nothing here yet</h2><p>pick a brief on the left and its chat opens here, or start one.</p><div class="actions"><button class="pill primary" data-action="new-chat" data-pane="${pane}">new chat</button><button class="pill" data-action="dump" data-pane="${pane}">open dump</button></div><p class="meta">follow is ${state.follow ? 'on' : 'off'} · ctrl \\ closes the split</p></div>`;
}

export { view, empty };
