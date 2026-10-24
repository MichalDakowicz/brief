import { useEffect, useState } from 'react';
import { Animated, Easing } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useReducedMotion } from '../../ui/useReducedMotion';

type Cell = { x: number; y: number; width: number; height: number };
const AnimatedPath = Animated.createAnimatedComponent(Path);
export function FolderLoop({ cells, width, height, open = true, delay = 0 }: { cells: Cell[]; width: number; height: number; open?: boolean; delay?: number }) {
  const reduced = useReducedMotion();
  const [draw] = useState(() => new Animated.Value(open ? 1 : 0));
  useEffect(() => {
    if (reduced !== false) { draw.setValue(open ? 1 : 0); return; }
    const animation = Animated.timing(draw, { toValue: open ? 1 : 0, delay: open ? delay : 0, duration: 280, easing: Easing.out(Easing.cubic), useNativeDriver: false });
    animation.start(); return () => animation.stop();
  }, [open, reduced, delay, draw]);
  if (!cells.length || !open) return null;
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
  const length = unique.reduce((total, point, index) => { const next = unique[(index + 1) % unique.length]!; return total + Math.hypot(next[0] - point[0], next[1] - point[1]); }, 0);
  return <Svg pointerEvents="none" width={width + 20} height={height + 20} viewBox={`-10 -10 ${width + 20} ${height + 20}`} style={{ position: 'absolute', left: -10, top: -10 }}><AnimatedPath d={path} fill="rgba(241,242,243,.025)" fillOpacity={draw} stroke="#3A3F46" strokeWidth={1.5} strokeDasharray={[length, length]} strokeDashoffset={draw.interpolate({ inputRange: [0, 1], outputRange: [length, 0] })} /></Svg>;
}
