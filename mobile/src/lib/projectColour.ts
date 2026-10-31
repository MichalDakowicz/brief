export type HSV = { h: number; s: number; v: number };
const clamp = (value: number) => Math.max(0, Math.min(1, value));
export function normalizeHex(value: string) {
  const hex = value.trim().replace(/^#/, '');
  return /^[\da-f]{3}$/i.test(hex) ? `#${[...hex].map(char => char + char).join('').toUpperCase()}` : /^[\da-f]{6}$/i.test(hex) ? `#${hex.toUpperCase()}` : undefined;
}
export function hsvToHex({ h, s, v }: HSV) {
  const hue = ((h % 360) + 360) % 360 / 60; const chroma = clamp(v) * clamp(s); const x = chroma * (1 - Math.abs(hue % 2 - 1));
  const rgb = hue < 1 ? [chroma, x, 0] : hue < 2 ? [x, chroma, 0] : hue < 3 ? [0, chroma, x] : hue < 4 ? [0, x, chroma] : hue < 5 ? [x, 0, chroma] : [chroma, 0, x];
  return `#${rgb.map(channel => Math.round((channel + clamp(v) - chroma) * 255).toString(16).padStart(2, '0')).join('').toUpperCase()}`;
}
export function hexToHSV(value: string): HSV {
  const hex = normalizeHex(value) ?? '#A3E635';
  const [r, g, b] = [1, 3, 5].map(index => parseInt(hex.slice(index, index + 2), 16) / 255) as [number, number, number];
  const max = Math.max(r, g, b); const min = Math.min(r, g, b); const delta = max - min;
  const hue = !delta ? 0 : max === r ? (g - b) / delta % 6 : max === g ? (b - r) / delta + 2 : (r - g) / delta + 4;
  return { h: (hue * 60 + 360) % 360, s: max ? delta / max : 0, v: max };
}
