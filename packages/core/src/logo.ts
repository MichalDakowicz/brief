type Ease = readonly [number, number, number, number];
type Key = readonly [number, number, Ease?];
function bezier(x: number, [x1, y1, x2, y2]: Ease) {
  const sample = (t: number, a: number, b: number) =>
    3 * (1 - t) ** 2 * t * a + 3 * (1 - t) * t * t * b + t ** 3;
  let lo = 0,
    hi = 1;
  for (let i = 0; i < 16; i++) {
    const mid = (lo + hi) / 2;
    if (sample(mid, x1, x2) < x) lo = mid;
    else hi = mid;
  }
  return sample((lo + hi) / 2, y1, y2);
}
function at(t: number, keys: readonly Key[]) {
  for (let i = 1; i < keys.length; i++) {
    const a = keys[i - 1],
      b = keys[i];
    if (t <= b[0]) {
      const p = Math.max(0, (t - a[0]) / (b[0] - a[0]));
      return a[1] + (b[1] - a[1]) * (a[2] ? bezier(p, a[2]) : p);
    }
  }
  return keys.at(-1)![1];
}
export function logoFrame(ms: number) {
  const t = Math.min(ms / 3400, 1);
  return {
    whole: t < 0.44,
    draw: at(t, [
      [0, 0, [0.5, 0, 0.3, 1]],
      [0.38, 1],
      [1, 1],
    ]),
    x: at(t, [
      [0, 0],
      [0.44, 0, [0.2, 0.7, 0.3, 1]],
      [0.54, 4, [0.45, 0, 0.2, 1]],
      [0.82, -56],
      [1, -56],
    ]),
    y: at(t, [
      [0, 0],
      [0.44, 0, [0.25, 0.6, 0.35, 1]],
      [0.62, -16, [0.5, 0, 0.75, 1]],
      [0.79, 51.5, [0.2, 0.6, 0.3, 1]],
      [0.86, 50],
      [1, 50],
    ]),
    angle: at(t, [
      [0, 0],
      [0.44, 0],
      [0.5, -6, [0.45, 0, 0.25, 1]],
      [0.8, 50, [0.3, 0, 0.3, 1]],
      [0.88, 45],
      [1, 45],
    ]),
    cornerLime: t >= 0.56 && t < 1,
    cursor: at(t, [
      [0, 0],
      [0.8, 0, [0.3, 0, 0.2, 1]],
      [0.85, 1],
      [1, 1],
    ]),
    letters: [3450, 3500, 3730, 3780, 3890].filter((delay) => ms >= delay)
      .length,
  };
}
