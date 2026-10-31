import { state, find, children } from './shelf-state.js';

// Timings and folded origins follow the app's ShelfCell, FolderTile, and FolderLoop.
const cubicOut = 'cubic-bezier(0.333333, 1, 0.666667, 1)';
const angles = [-7, 3, -2];
// React Native's default timing is inOut(bezier(.42, 0, 1, 1)).
function nativeEase(value) {
  const ease = (x) => {
    let low = 0,
      high = 1,
      t = 0;
    for (let i = 0; i < 24; i++) {
      t = (low + high) / 2;
      const bx = 3 * (1 - t) * (1 - t) * t * 0.42 + 3 * (1 - t) * t * t + t * t * t;
      if (bx < x) low = t;
      else high = t;
    }
    return 3 * (1 - t) * t * t + t * t * t;
  };
  return value < 0.5 ? ease(value * 2) / 2 : 1 - ease((1 - value) * 2) / 2;
}
function sample(duration, frame) {
  const steps = Math.ceil(duration / 8);
  return Array.from({ length: steps + 1 }, (_, index) => ({
    ...frame(index / steps),
    offset: index / steps,
  }));
}
export function initFolderMotion(grid) {
  let open = new Set(state.expanded),
    running = new Set();
  const reduced = () =>
    document.body.dataset.motion === 'reduced' ||
    (document.body.dataset.motion !== 'full' &&
      matchMedia('(prefers-reduced-motion: reduce)').matches);
  function play(node, frames, options) {
    const animation = node.animate(frames, options);
    running.add(animation);
    animation.finished.then(
      () => running.delete(animation),
      () => running.delete(animation),
    );
    return animation;
  }
  function capture() {
    const bounds = grid.getBoundingClientRect(),
      cells = new Map();
    grid.querySelectorAll('[data-id]').forEach((node) => {
      const rect = node.getBoundingClientRect(),
        matrix = new DOMMatrix(getComputedStyle(node).transform);
      cells.set(node.dataset.id, {
        x: rect.left - bounds.left,
        y: rect.top - bounds.top,
        width: node.offsetWidth,
        scale: Math.hypot(matrix.a, matrix.b),
        angle: (Math.atan2(matrix.b, matrix.a) * 180) / Math.PI,
        clone: node.cloneNode(true),
      });
    });
    for (const animation of running) animation.cancel();
    running.clear();
    grid.querySelectorAll('.folder-flight').forEach((node) => node.remove());
    return cells;
  }
  function animate(previous) {
    const next = new Set(state.expanded),
      opening = [...next].filter((id) => !open.has(id)),
      closing = [...open].filter((id) => !next.has(id));
    open = next;
    if (reduced()) return;
    const changed = new Set([...opening, ...closing]),
      targets = new Map();
    grid.querySelectorAll('[data-id]').forEach((node) => targets.set(node.dataset.id, node));
    const transform = (x, y, scale = 1, angle = 0) =>
      `translate(${x}px, ${y}px) scale(${scale}) rotate(${angle}deg)`;
    function origin(folder, order) {
      return {
        x: folder.offsetLeft + folder.offsetWidth * (0.08 + Math.min(order, 2) * 0.14),
        y: folder.offsetTop + folder.offsetWidth * 0.14,
      };
    }
    for (const [id, node] of targets) {
      const item = find(id),
        before = previous.get(id);
      if (item?.parent && opening.includes(item.parent)) {
        const folder = targets.get(item.parent);
        if (!folder) continue;
        const order = children(item.parent).findIndex((child) => child.id === id),
          folded = origin(folder, order);
        const x = (before?.x ?? folded.x) - node.offsetLeft,
          y = (before?.y ?? folded.y) - node.offsetTop,
          angle = before?.angle ?? angles[Math.min(order, 2)],
          scale = before?.scale ?? 0.58;
        const lifted = folded.y - node.offsetTop - 24;
        node.style.zIndex = '2';
        node.style.transformOrigin = 'top left';
        const animation = play(
          node,
          sample(480, (t) => {
            if (t <= 0.25)
              return {
                transform: transform(x, y + (lifted - y) * nativeEase(t * 4), scale, angle),
              };
            const fly = 1 - Math.pow(1 - (t - 0.25) / 0.75, 3);
            return {
              transform: transform(
                x * (1 - fly),
                lifted * (1 - fly),
                scale + (1 - scale) * fly,
                angle * (1 - fly),
              ),
            };
          }),
          { duration: 480, delay: order * 70, fill: 'backwards', easing: 'linear' },
        );
        animation.finished.then(
          () => {
            node.style.zIndex = '';
          },
          () => {},
        );
      } else if (before) {
        const dx = before.x - node.offsetLeft,
          dy = before.y - node.offsetTop;
        if (dx || dy)
          play(
            node,
            [
              { transform: transform(dx, dy, before.scale, before.angle) },
              { transform: transform(0, 0) },
            ],
            { duration: changed.size ? 360 : 200, easing: changed.size ? cubicOut : 'ease-out' },
          );
      }
    }
    for (const folderId of changed) {
      const folder = targets.get(folderId);
      if (!folder) continue;
      folder.style.zIndex = '3';
      const isOpen = opening.includes(folderId),
        projects = children(folderId);
      const tail = 360 + Math.max(0, projects.length - 1) * 70;
      const front = folder.querySelector('.fdf');
      const start = isOpen ? 1 : 40 / 48,
        end = isOpen ? 40 / 48 : 1;
      play(
        front,
        sample(240, (t) => ({ transform: `scaleY(${start + (end - start) * nativeEase(t)})` })),
        { duration: 240, delay: isOpen ? 0 : tail, easing: 'linear', fill: 'backwards' },
      );
      if (!isOpen) {
        folder.querySelectorAll('.fdp').forEach((sheet) =>
          play(sheet, [{ opacity: 0 }, { opacity: 1 }], {
            duration: 0,
            delay: tail,
            fill: 'backwards',
          }),
        );
        projects.forEach((project, order) => {
          const before = previous.get(project.id);
          if (!before) return;
          const ghost = before.clone,
            folded = origin(folder, order),
            angle = angles[Math.min(order, 2)];
          ghost.classList.add('folder-flight');
          ghost.setAttribute('aria-hidden', 'true');
          ghost.inert = true;
          Object.assign(ghost.style, {
            position: 'absolute',
            left: '0',
            top: '0',
            width: before.width + 'px',
            zIndex: '2',
            pointerEvents: 'none',
            transformOrigin: 'top left',
          });
          ghost.querySelectorAll('button').forEach((button) => (button.tabIndex = -1));
          grid.append(ghost);
          const animation = play(
            ghost,
            [
              { transform: transform(before.x, before.y, before.scale, before.angle) },
              { transform: transform(folded.x, folded.y, 0.58, angle) },
            ],
            { duration: 360, delay: order * 70, easing: cubicOut, fill: 'both' },
          );
          animation.finished.then(
            () => ghost.remove(),
            () => ghost.remove(),
          );
        });
      } else {
        const path = grid.querySelector(`[data-folder-outline="${CSS.escape(folderId)}"] path`);
        if (path) {
          const length = path.getTotalLength();
          play(
            path,
            [
              { strokeDasharray: `${length} ${length}`, strokeDashoffset: length, fillOpacity: 0 },
              { strokeDasharray: `${length} ${length}`, strokeDashoffset: 0, fillOpacity: 1 },
            ],
            {
              duration: 280,
              delay: 120 + projects.length * 70,
              easing: cubicOut,
              fill: 'backwards',
            },
          );
        }
      }
    }
  }
  return { capture, animate };
}
