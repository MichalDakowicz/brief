import { stage, state, save, fraction } from './W003-model.js';
function setRatio(value, divider) {
  const index = Number(divider.dataset.divider);
  const lower = state.panes.length === 3 && index ? state.cuts[0] + 0.15 : 0.25;
  const upper = state.panes.length === 3 && !index ? state.cuts[1] - 0.15 : 0.75;
  const ratio = Math.max(lower, Math.min(upper, value));
  if (state.panes.length === 2) state.ratio = ratio;
  else state.cuts[index] = ratio;
  stage.style.gridTemplateColumns =
    state.panes.length === 2
      ? ratio + 'fr ' + (1 - ratio) + 'fr'
      : state.cuts[0] +
        'fr ' +
        (state.cuts[1] - state.cuts[0]) +
        'fr ' +
        (1 - state.cuts[1]) +
        'fr';
  divider.style.left = ratio * 100 + '%';
  divider.setAttribute('aria-valuenow', Math.round(ratio * 100));
  divider.querySelector('.handle').textContent = fraction(ratio);
}
stage.addEventListener('pointerdown', (event) => {
  const edge = event.target.closest('.divider, .figure-edge');
  if (!edge) return;
  event.preventDefault();
  const figures = edge.classList.contains('figure-edge');
  const startX = event.clientX,
    startWidth = state.figureWidth;
  edge.setPointerCapture(event.pointerId);
  edge.classList.add('dragging');
  if (!figures)
    for (const cut of [1 / 3, 0.5, 2 / 3])
      stage.insertAdjacentHTML(
        'beforeend',
        `<span class="snap-mark" style="left:${cut * 100}%"></span>`,
      );
  const move = (current) => {
    if (figures) {
      state.figureWidth = Math.max(260, Math.min(440, startWidth + startX - current.clientX));
      const aside = edge.closest('.figures');
      aside.style.width = `${state.figureWidth}px`;
      edge.setAttribute('aria-valuenow', state.figureWidth);
      const output = aside.querySelector('output');
      output.hidden = false;
      output.textContent = Math.round(state.figureWidth);
    } else
      setRatio((current.clientX - stage.getBoundingClientRect().left) / stage.clientWidth, edge);
  };
  const end = () => {
    edge.removeEventListener('pointermove', move);
    edge.removeEventListener('pointerup', end);
    edge.removeEventListener('pointercancel', end);
    edge.removeEventListener('lostpointercapture', end);
    edge.classList.remove('dragging');
    if (!figures) {
      const current =
        state.panes.length === 2 ? state.ratio : state.cuts[Number(edge.dataset.divider)];
      const nearest = [1 / 3, 0.5, 2 / 3].sort(
        (a, b) => Math.abs(a - current) - Math.abs(b - current),
      )[0];
      if (Math.abs(nearest - current) < 0.045) {
        stage.style.transition = 'grid-template-columns 120ms ease';
        setRatio(nearest, edge);
      }
      stage.querySelectorAll('.snap-mark').forEach((element) => element.remove());
    } else edge.closest('.figures').querySelector('output').hidden = true;
    save();
  };
  stage.style.transition = '';
  edge.addEventListener('pointermove', move);
  edge.addEventListener('pointerup', end);
  edge.addEventListener('pointercancel', end);
  edge.addEventListener('lostpointercapture', end);
});
stage.addEventListener('dblclick', (event) => {
  const edge = event.target.closest('.divider');
  if (edge) {
    setRatio(state.panes.length === 2 ? 0.5 : (Number(edge.dataset.divider) + 1) / 3, edge);
    save();
  }
});

export { setRatio };
