import Svg, { Path } from 'react-native-svg';

type Cell = { x: number; y: number; width: number; height: number };
export function FolderLoop({ cells, width, height }: { cells: Cell[]; width: number; height: number }) {
  if (!cells.length) return null;
  const rows = new Map<number, Cell[]>();
  for (const cell of cells) { const row = Math.round(cell.y); rows.set(row, [...rows.get(row) ?? [], cell]); }
  const bands = [...rows.values()].sort((a, b) => a[0]!.y - b[0]!.y).map(row => ({ left: Math.min(...row.map(c => c.x)) - 6, right: Math.max(...row.map(c => c.x + c.width)) + 6, top: row[0]!.y - 8, bottom: Math.max(...row.map(c => c.y + c.height)) + 8 }));
  const first = bands[0]!; const last = bands.at(-1)!;
  const points: [number, number][] = [[first.left, first.top], [first.right, first.top]];
  for (let i = 1; i < bands.length; i++) { const previous = bands[i - 1]!; const band = bands[i]!; const join = (previous.bottom + band.top) / 2; points.push([previous.right, join], [band.right, join]); }
  points.push([last.right, last.bottom], [last.left, last.bottom]);
  for (let i = bands.length - 2; i >= 0; i--) { const band = bands[i]!; const next = bands[i + 1]!; const join = (band.bottom + next.top) / 2; points.push([next.left, join], [band.left, join]); }
  const unique = points.filter((p, i) => p[0] !== points[(i + points.length - 1) % points.length]![0] || p[1] !== points[(i + points.length - 1) % points.length]![1]);
  const corners = unique.map((p, i) => { const previous = unique[(i + unique.length - 1) % unique.length]!; const next = unique[(i + 1) % unique.length]!; const before = Math.hypot(p[0] - previous[0], p[1] - previous[1]); const after = Math.hypot(next[0] - p[0], next[1] - p[1]); const r = Math.min(22, before / 2, after / 2); return { p, a: [p[0] + (previous[0] - p[0]) * r / before, p[1] + (previous[1] - p[1]) * r / before], b: [p[0] + (next[0] - p[0]) * r / after, p[1] + (next[1] - p[1]) * r / after] }; });
  const path = corners.map((c, i) => `${i ? 'L' : 'M'}${c.a.join(' ')}Q${c.p.join(' ')} ${c.b.join(' ')}`).join('') + 'Z';
  return <Svg pointerEvents="none" width={width + 20} height={height + 20} viewBox={`-10 -10 ${width + 20} ${height + 20}`} style={{ position: 'absolute', left: -10, top: -10 }}><Path d={path} fill="rgba(241,242,243,.025)" stroke="#3A3F46" strokeWidth={1.5} /></Svg>;
}
