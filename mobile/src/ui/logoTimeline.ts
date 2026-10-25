type Ease = readonly [number, number, number, number];
type Key = readonly [number, number, Ease?];
const peel: Ease = [.2, .7, .3, 1];

export function bezier(x: number, [x1, y1, x2, y2]: Ease) {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const sample = (t: number, a: number, b: number) => 3 * (1 - t) ** 2 * t * a + 3 * (1 - t) * t * t * b + t ** 3;
  let lo = 0; let hi = 1;
  for (let i = 0; i < 16; i++) { const mid = (lo + hi) / 2; if (sample(mid, x1, x2) < x) lo = mid; else hi = mid; }
  return sample((lo + hi) / 2, y1, y2);
}
function at(t: number, keys: readonly Key[]) {
  for (let i = 1; i < keys.length; i++) {
    const a = keys[i - 1]!; const b = keys[i]!;
    if (t <= b[0]) { const p = Math.max(0, (t - a[0]) / (b[0] - a[0])); return a[1] + (b[1] - a[1]) * (a[2] ? bezier(p, a[2]) : p); }
  }
  return keys.at(-1)![1];
}

// R11's v4 keyframes; one clock for native and web.
export function logoFrame(ms: number, short = false) {
  const t = Math.max(0, Math.min(ms / 3400, 1));
  if (short) {
    const p = Math.max(0, Math.min(ms / 800, 1)); const eased = bezier(p, peel);
    return { whole: false, draw: 1, x: -56 * eased,
      y: at(p, [[0, 0, peel], [.3, -16, peel], [.85, 50], [1, 50]]),
      angle: 45 * eased, cornerLime: p < 1, cursor: 1,
      cursorVisible: p >= .66 && (p < .81 || p >= .91), cursorLime: false, letters: 0 };
  }
  return {
    whole: t < .44,
    draw: at(t, [[0, 0, [.5, 0, .3, 1]], [.38, 1], [1, 1]]),
    x: at(t, [[0, 0], [.44, 0, peel], [.54, 4, [.45, 0, .2, 1]], [.82, -56], [1, -56]]),
    y: at(t, [[0, 0], [.44, 0, [.25, .6, .35, 1]], [.62, -16, [.5, 0, .75, 1]], [.79, 51.5, [.2, .6, .3, 1]], [.86, 50], [1, 50]]),
    angle: at(t, [[0, 0], [.44, 0], [.5, -6, [.45, 0, .25, 1]], [.8, 50, [.3, 0, .3, 1]], [.88, 45], [1, 45]]),
    cornerLime: t >= .56 && t < 1,
    cursor: at(t, [[0, 0], [.8, 0, [.3, 0, .2, 1]], [.85, 1], [1, 1]]),
    cursorVisible: t >= .8 && !(t >= .895 && t < .93 || t >= .945 && t < .96),
    cursorLime: t < 1,
    letters: [3450, 3500, 3730, 3780, 3890].filter(delay => ms >= delay).length,
  };
}
