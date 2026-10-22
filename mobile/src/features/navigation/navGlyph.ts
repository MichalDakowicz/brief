type Point = [number, number];
type Stroke = { d: string; opacity: number };

// Compatible cubic segments let the approved mode/sort strokes interpolate on a flip.
function line(x: number, y: number, endX: number, endY: number): Stroke {
  let d = `M${x} ${y}`;
  for (let step = 1; step <= 8; step++) {
    const point = (fraction: number) => `${x + (endX - x) * fraction} ${y + (endY - y) * fraction}`;
    d += `C${point((step - 2 / 3) / 8)} ${point((step - 1 / 3) / 8)} ${point(step / 8)}`;
  }
  return { d, opacity: 1 };
}
function square(y: number): Stroke {
  const x = 4, size = 6, r = 1.6, k = r * .55228475;
  const start: Point = [x + r, y];
  const segments: [Point, Point, Point][] = [
    [[x + size - r, y], [x + size - r, y], [x + size - r, y]],
    [[x + size - r + k, y], [x + size, y + r - k], [x + size, y + r]],
    [[x + size, y + size - r], [x + size, y + size - r], [x + size, y + size - r]],
    [[x + size, y + size - r + k], [x + size - r + k, y + size], [x + size - r, y + size]],
    [[x + r, y + size], [x + r, y + size], [x + r, y + size]],
    [[x + r - k, y + size], [x, y + size - r + k], [x, y + size - r]],
    [[x, y + r], [x, y + r], [x, y + r]],
    [[x, y + r - k], [x + r - k, y], start],
  ];
  return { d: `M${start.join(' ')}${segments.map(points => `C${points.flat().join(' ')}`).join('')}`, opacity: 1 };
}
const absent = { ...line(18, 12, 18, 12), opacity: 0 };
export const navGlyphs: Record<string, Stroke[]> = {
  normal: [line(4, 6, 20, 6), line(10, 12, 20, 12), line(10, 18, 17, 18), line(6, 9, 6, 18), line(6, 18, 8, 18), line(6, 12, 8, 12)],
  raw: [line(9, 6, 20, 6), line(9, 12, 20, 12), line(9, 18, 20, 18), line(4.5, 6, 4.51, 6), line(4.5, 18, 4.51, 18), line(4.5, 12, 4.51, 12)],
  sort: [line(4, 6, 13, 6), line(4, 12, 10, 12), line(4, 18, 7, 18), line(18, 5, 18, 19), line(14.5, 15.5, 18, 19), line(18, 19, 21.5, 15.5)],
  sortUp: [line(4, 6, 7, 6), line(4, 12, 10, 12), line(4, 18, 13, 18), line(18, 19, 18, 5), line(14.5, 8.5, 18, 5), line(18, 5, 21.5, 8.5)],
  sortKind: [square(4.5), line(14, 7.5, 20, 7.5), square(13.5), line(14, 16.5, 20, 16.5), absent, absent],
};
