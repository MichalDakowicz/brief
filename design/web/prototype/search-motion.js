import { $, state, sourceSet } from './search-model.js';

export function reducedMotion() {
  const mode = document.documentElement.dataset.motion;
  return mode === 'reduced' || (mode !== 'full' && matchMedia('(prefers-reduced-motion: reduce)').matches);
}
export function wireMotion() {
  let pending, previous, animation;
  function schedule() {
    cancelAnimationFrame(pending);
    pending = requestAnimationFrame(() => {
      const root = $('#search-results');
      if (state.mode !== 'search') {
        previous = null;
        return;
      }
      const focused = document.activeElement.closest('.br, .rcw10.fr');
      const target =
        focused && root.contains(focused)
          ? focused
          : sourceSet() === 'solar'
            ? $('.rcw10.fr', root)
            : $('.br.frw3', root);
      if (!target) {
        previous = null;
        return;
      }
      const rect = target.getBoundingClientRect(),
        parent = root.getBoundingClientRect();
      const box = {
        x: rect.left - parent.left + root.scrollLeft,
        y: rect.top - parent.top + root.scrollTop,
        width: rect.width,
        height: rect.height,
      };
      const ring = document.createElement('div');
      ring.className = 'search-ring';
      ring.setAttribute('aria-hidden', 'true');
      $('.search-ring', root)?.remove();
      Object.assign(ring.style, {
        left: `${box.x}px`,
        top: `${box.y}px`,
        width: `${box.width}px`,
        height: `${box.height}px`,
      });
      root.append(ring);
      animation?.cancel();
      if (previous && !reducedMotion())
        animation = ring.animate(
          [
            {
              transform: `translate(${previous.x - box.x}px, ${previous.y - box.y}px)`,
              width: `${previous.width}px`,
              height: `${previous.height}px`,
            },
            { transform: 'none', width: `${box.width}px`, height: `${box.height}px` },
          ],
          { duration: 90, easing: 'ease-out' },
        );
      previous = box;
    });
  }
  document.addEventListener('search:render', schedule);
  $('#search-results').addEventListener('focusin', schedule);
  window.addEventListener('resize', schedule);
}
