import { Image } from 'react-native';
import Svg, { Path, Circle, Rect, SvgXml } from 'react-native-svg';
import { useMemo } from 'react';
import { colors } from '../design/tokens';
import { normalizeProjectSVG } from '../lib/projectSVG';

// Geometry from the approved R31 project icon picker.
const glyphs = {
  cap: <><Path d="M2.5 9.5L12 5l9.5 4.5L12 14z" /><Path d="M6.5 11.5V16c3 2.5 8 2.5 11 0v-4.5M21.5 9.5V14" /></>,
  cube: <><Path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z" /><Path d="M4 7.5l8 4.5 8-4.5M12 12v9" /></>,
  globe: <><Circle cx="12" cy="12" r="8.5" /><Path d="M3.5 12h17M12 3.5c2.6 2.6 2.6 14.4 0 17M12 3.5c-2.6 2.6-2.6 14.4 0 17" /></>,
  house: <><Path d="M4 11l8-6.5 8 6.5V20H4z" /><Path d="M10 20v-5h4v5" /></>,
  layers: <><Path d="M12 4l8 4-8 4-8-4z" /><Path d="M4 12l8 4 8-4M4 16l8 4 8-4" /></>,
  lidar: <><Path d="M12 20L5 6M12 20l7-14M12 20V5" /><Circle cx="12" cy="20" r="1" /></>,
  note: <><Path d="M6 3.5h8l4 4v13H6z" /><Path d="M14 3.5v4h4M9 12h6M9 16h4" /></>,
  pulse: <><Path d="M3 12h4l2-5 4 10 2-5h6" /></>,
  radar: <><Circle cx="12" cy="12" r="8.5" /><Circle cx="12" cy="12" r="4.5" /><Path d="M12 12l6-6" /></>,
  server: <><Rect x="4" y="4" width="16" height="7" rx="2" /><Rect x="4" y="13" width="16" height="7" rx="2" /><Path d="M8 7.5h.01M8 16.5h.01" /></>,
  sigma: <><Path d="M17 5H7l6 7-6 7h10" /></>,
  sonar: <><Path d="M4.5 9a10.5 10.5 0 0 1 15 0M7.8 12.4a6 6 0 0 1 8.4 0" /><Circle cx="12" cy="16.5" r="1.6" /></>,
  spark: <><Path d="M11 3l1.8 5.2L18 10l-5.2 1.8L11 17l-1.8-5.2L4 10l5.2-1.8z" /><Path d="M18 15.5l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z" /></>,
  sun: <><Circle cx="12" cy="12" r="4" /><Path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4" /></>,
  term: <><Rect x="3" y="4.5" width="18" height="15" rx="3.5" /><Path d="M7.5 10l2.5 2-2.5 2M12.5 15h4" /></>,
};
export const projectIcons = Object.keys(glyphs) as (keyof typeof glyphs)[];
export function ProjectIcon({ name, size = 32, color = colors.ground }: { name: string; size?: number; color?: string }) {
  const xml = useMemo(() => { if (!name.startsWith('svg:')) return; try { return normalizeProjectSVG(name.slice(4)).slice(4); } catch { return; } }, [name]);
  if (xml) return <SvgXml xml={xml} width={size} height={size} color={color} />;
  if (name.startsWith('data:image/')) return <Image source={{ uri: name }} style={{ width: size, height: size, borderRadius: size / 5 }} resizeMode="contain" accessible={false} />;
  const key = name === 'terminal' ? 'term' : name;
  return <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>{glyphs[key as keyof typeof glyphs] ?? glyphs.term}</Svg>;
}
