import { useEffect, useState, type RefObject } from 'react';
type Cell = { x: number; y: number; width: number; height: number };
type Point = [number, number];
// Geometry follows the prototype's shelf-folder-outline.js, including wrapped rows.
function outline(cells: Cell[]) {
  const rows = new Map<number, Cell[]>();
  for (const cell of cells) rows.set(cell.y, [...(rows.get(cell.y) ?? []), cell]);
  const bands = [...rows.values()]
    .sort((a, b) => a[0].y - b[0].y)
    .map((row) => ({
      left: Math.min(...row.map((c) => c.x)) - 6,
      right: Math.max(...row.map((c) => c.x + c.width)) + 6,
      top: row[0].y - 8,
      bottom: Math.max(...row.map((c) => c.y + c.height)) + 8,
    }));
  if (!bands.length) return '';
  const first = bands[0],
    last = bands.at(-1)!,
    points: Point[] = [
      [first.left, first.top],
      [first.right, first.top],
    ];
  for (let i = 1; i < bands.length; i++) {
    const previous = bands[i - 1],
      band = bands[i],
      join = (previous.bottom + band.top) / 2;
    points.push([previous.right, join], [band.right, join]);
  }
  points.push([last.right, last.bottom], [last.left, last.bottom]);
  for (let i = bands.length - 2; i >= 0; i--) {
    const band = bands[i],
      next = bands[i + 1],
      join = (band.bottom + next.top) / 2;
    points.push([next.left, join], [band.left, join]);
  }
  const unique = points.filter(
    (point, i) =>
      point[0] !== points[(i + points.length - 1) % points.length][0] ||
      point[1] !== points[(i + points.length - 1) % points.length][1],
  );
  return (
    unique
      .map((point, i) => {
        const previous = unique[(i + unique.length - 1) % unique.length],
          next = unique[(i + 1) % unique.length],
          before = Math.hypot(point[0] - previous[0], point[1] - previous[1]),
          after = Math.hypot(next[0] - point[0], next[1] - point[1]),
          radius = Math.min(22, before / 2, after / 2),
          a = point.map((n, k) => n + ((previous[k] - n) * radius) / before),
          b = point.map((n, k) => n + ((next[k] - n) * radius) / after);
        return `${i ? 'L' : 'M'}${a.join(' ')}Q${point.join(' ')} ${b.join(' ')}`;
      })
      .join('') + 'Z'
  );
}
export function FolderOutlines({ grid, layout }: { grid: RefObject<HTMLDivElement | null>; layout: string }) {
  const [paths, setPaths] = useState<string[]>([]);
  useEffect(() => {
    const node = grid.current;
    if (!node) return;
    const measure = () =>
      setPaths(
        [...node.querySelectorAll('.folder-group.open')].map((group) =>
          outline(
            [...group.children]
              .filter((child) => child.classList.contains('project-tile') && !child.classList.contains('drag-source'))
              .map((child) => {
                const e = child as HTMLElement;
                return { x: e.offsetLeft, y: e.offsetTop, width: e.offsetWidth, height: 170 };
              }),
          ),
        ),
      );
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [grid, layout]);
  return (
    <svg className="folder-outlines" aria-hidden="true">
      {paths.map((path, i) => (
        <path key={i} d={path} fill="rgba(241,242,243,.025)" stroke="#3A3F46" strokeWidth="1.5" />
      ))}
    </svg>
  );
}
