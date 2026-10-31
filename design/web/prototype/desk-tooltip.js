import { commands, state, html } from './desk-state.js';
export function initCommandTooltip(content) {
  const tip = document.createElement('div');
  tip.id = 'desk-command-tip';
  tip.setAttribute('role', 'tooltip');
  tip.hidden = true;
  document.body.append(tip);
  function show(tile) {
    tile.removeAttribute('title');
    const name = tile.dataset.command,
      command = commands.find((row) => row[0] === name)?.[2] || '$' + name,
      rect = tile.getBoundingClientRect();
    tip.innerHTML = `<code>${html(command)}</code><span>in ~/dev/${html(state.project)} · click runs · shift click with arguments</span>`;
    tip.hidden = false;
    tip.style.left = Math.max(78, Math.min(innerWidth - tip.offsetWidth - 12, rect.left)) + 'px';
    tip.style.top = rect.bottom + 8 + 'px';
    tile.setAttribute('aria-describedby', tip.id);
  }
  content.addEventListener('pointerover', (e) => {
    const tile = e.target.closest('[data-command]');
    if (tile && !tile.contains(e.relatedTarget)) show(tile);
  });
  content.addEventListener('pointerout', (e) => {
    const tile = e.target.closest('[data-command]');
    if (tile && !tile.contains(e.relatedTarget)) tip.hidden = true;
  });
  content.addEventListener('focusin', (e) => {
    const tile = e.target.closest('[data-command]');
    if (tile) show(tile);
  });
  content.addEventListener('focusout', () => (tip.hidden = true));
  content.addEventListener('click', () => (tip.hidden = true));
}
