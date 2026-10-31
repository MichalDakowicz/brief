import { state, fixture, icon, subscribe, update } from './project-state.js';
const colours = ['#FBBF24', '#A3E635', '#7FB52A', '#4A4F57', '#2E3238', '#23262B'];
export function initFigures() {
  const side = document.querySelector('#project-figures');
  function render() {
    document
      .querySelector('.project-workspace')
      .classList.toggle('without-figures', !state.figures);
    side.hidden = !state.figures;
    document.querySelector('#toggle-figures').setAttribute('aria-pressed', String(state.figures));
    const statuses = ['needs you', 'on it', 'back', 'up next', 'done', 'parked'],
      counts = statuses.map(
        (name, index) =>
          (index === 4
            ? state.boardFixtures
              ? 9
              : 12
            : index === 5
              ? state.boardFixtures
                ? 0
                : 2
              : 0) + state.rows.filter((row) => row.status === name).length,
      ),
      total = counts.reduce((a, b) => a + b, 0);
    side.innerHTML = `<header><b>figures</b><span>brief · ${27 + state.rows.length - fixture.length - (state.boardFixtures ? 5 : 0) - state.rows.filter((row) => row.status === 'archive').length}</span><button id="close-project-figures" aria-label="Close figures">${icon('x', 14)}</button></header><div class="figure-label">where it stands</div><div class="state-bars">${counts.map((count, index) => `<i style="width:${(count / total) * 100}%;background:${colours[index]}"></i>`).join('')}</div><div class="state-legend">${statuses.map((name, index) => `<span><i style="background:${colours[index]}"></i>${name}<em>${counts[index]}</em></span>`).join('')}</div><div class="figure-label kind-label">by kind</div>${[
      ['glitch', 9],
      ['idea', 6],
      ['removal', 3],
      ['question', 3],
      ['research', 2],
      ['copy', 1],
    ]
      .map(
        ([kind, count]) =>
          `<div class="kind-stat">${icon('k-' + kind, 15)}<span>${kind}<i><i style="width:${Math.round((count / 9) * 100)}%"></i></i></span><em>${count}</em></div>`,
      )
      .join('')}<div class="figure-label kind-label">its desk</div>${[
      ['desk', 'michu-pc', 'rail-icons worktree · 3 files changed', '#A3E635'],
      ['globe', 'localhost:3000', 'next dev · running', '#A3E635'],
      ['box', 'brief web 1.4.0', 'shipped · 2 d ago', '#9B9FA6'],
      ['term', '$test', '42 passed · 12 m ago', '#A3E635'],
      ['term', '$deploy', 'waits for the redirect fix', '#FBBF24'],
    ]
      .map(
        ([image, title, detail, colour]) =>
          `<div class="desk-stat">${icon(image, 16)}<span><b>${title}</b><small>${detail}</small></span><i style="background:${colour}"></i></div>`,
      )
      .join('')}`;
  }
  side.addEventListener('click', (event) => {
    if (event.target.closest('#close-project-figures')) update({ figures: false });
  });
  document
    .querySelector('#toggle-figures')
    .addEventListener('click', () => update({ figures: !state.figures }));
  document.addEventListener('keydown', (event) => {
    if (
      event.key.toLowerCase() === 'f' &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.target.closest('input,textarea,[contenteditable]') &&
      !document.querySelector('dialog[open]')
    ) {
      event.preventDefault();
      update({ figures: !state.figures });
    }
  });
  subscribe(render);
  render();
}
