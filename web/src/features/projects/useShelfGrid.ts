import { useLayoutEffect, useRef, type FocusEvent, type RefObject } from 'react';
type Cell = { x: number; y: number; width: number; parent?: string; clone: HTMLElement };
const reduced = () =>
  document.documentElement.dataset.motion === 'reduced' ||
  (document.documentElement.dataset.motion !== 'full' && matchMedia('(prefers-reduced-motion: reduce)').matches);

// Roving focus and FLIP/folder flight adapted from prototype/shelf-grid.js and
// shelf-folder-motion.js. Clones never participate in focus or record updates.
export function useShelfGrid(grid: RefObject<HTMLDivElement | null>, layout: string) {
  const previous = useRef(new Map<string, Cell>()),
    focus = useRef<string | null>(null),
    running = useRef<Animation[]>([]);
  useLayoutEffect(() => {
    const root = grid.current;
    if (!root) return;
    running.current.forEach((animation) => animation.cancel());
    running.current = [];
    root.querySelectorAll('.folder-flight').forEach((node) => node.remove());
    const nodes = [...root.querySelectorAll<HTMLElement>('[data-shelf-id]')],
      targets = new Map(nodes.map((node) => [node.dataset.shelfId!, node])),
      old = previous.current,
      oldFocus = focus.current,
      parent = oldFocus ? old.get(oldFocus)?.parent : undefined;
    const selected = targets.get(oldFocus ?? '') ?? targets.get(parent ?? '') ?? nodes[0];
    nodes.forEach((node) => {
      const button = node.querySelector<HTMLElement>('.tile-main');
      if (button) button.tabIndex = node === selected ? 0 : -1;
    });
    focus.current = selected?.dataset.shelfId ?? null;
    if (oldFocus && !targets.has(oldFocus) && document.activeElement === document.body)
      selected?.querySelector<HTMLElement>('.tile-main')?.focus();
    const play = (node: HTMLElement, frames: Keyframe[], options: KeyframeAnimationOptions) => {
      const animation = node.animate(frames, options);
      running.current.push(animation);
      return animation;
    };
    if (!reduced()) {
      for (const [id, node] of targets) {
        const before = old.get(id),
          folder = targets.get(node.dataset.shelfParent ?? '');
        if (before) {
          const dx = before.x - node.offsetLeft,
            dy = before.y - node.offsetTop;
          if (dx || dy)
            play(node, [{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], {
              duration: 200,
              easing: 'ease-out',
            });
        } else if (folder && old.size) {
          const index = nodes.filter((item) => item.dataset.shelfParent === node.dataset.shelfParent).indexOf(node),
            x = folder.offsetLeft + folder.offsetWidth * (0.08 + Math.min(index, 2) * 0.14) - node.offsetLeft,
            y = folder.offsetTop + folder.offsetWidth * 0.14 - node.offsetTop;
          play(
            node,
            [
              {
                transform: `translate(${x}px,${y}px) scale(.58) rotate(${[-7, 3, -2][Math.min(index, 2)]}deg)`,
                transformOrigin: 'top left',
              },
              { transform: `translate(${x}px,${y - 24}px) scale(.58)`, transformOrigin: 'top left', offset: 0.25 },
              { transform: 'none', transformOrigin: 'top left' },
            ],
            { duration: 480, delay: index * 70, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' },
          );
        }
      }
      for (const [id, before] of old) {
        const folder = targets.get(before.parent ?? '');
        if (targets.has(id) || !folder) continue;
        const ghost = before.clone;
        ghost.classList.add('folder-flight');
        ghost.inert = true;
        ghost.setAttribute('aria-hidden', 'true');
        ghost.querySelectorAll('button').forEach((button) => { button.tabIndex = -1; });
        Object.assign(ghost.style, {
          position: 'absolute',
          left: '0',
          top: '0',
          width: before.width + 'px',
          zIndex: '2',
          pointerEvents: 'none',
          transformOrigin: 'top left',
        });
        root.append(ghost);
        const animation = play(
          ghost,
          [
            { transform: `translate(${before.x}px,${before.y}px)` },
            {
              transform: `translate(${folder.offsetLeft + folder.offsetWidth * 0.08}px,${folder.offsetTop + folder.offsetWidth * 0.14}px) scale(.58) rotate(-7deg)`,
            },
          ],
          { duration: 360, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'both' },
        );
        void animation.finished.then(
          () => ghost.remove(),
          () => ghost.remove(),
        );
      }
    }
    previous.current = new Map(
      nodes.map((node) => [
        node.dataset.shelfId!,
        {
          x: node.offsetLeft,
          y: node.offsetTop,
          width: node.offsetWidth,
          parent: node.dataset.shelfParent,
          clone: node.cloneNode(true) as HTMLElement,
        },
      ]),
    );
  }, [grid, layout]);
  useLayoutEffect(() => () => running.current.forEach((animation) => animation.cancel()), []);
  return (event: FocusEvent<HTMLDivElement>) => {
    const tile = (event.target as HTMLElement).closest<HTMLElement>('[data-shelf-id]');
    if (!tile) return;
    focus.current = tile.dataset.shelfId!;
    event.currentTarget.querySelectorAll<HTMLButtonElement>('.tile-main').forEach((button) => {
      button.tabIndex = button.closest('[data-shelf-id]') === tile ? 0 : -1;
    });
  };
}
