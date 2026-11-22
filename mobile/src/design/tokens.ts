import { colors as sharedColors } from '@brief/core/tokens';

export const colors = {
  ...sharedColors,
  offlineEdge: '#4A4F57', pressed: '#3A3F46', livePressed: '#B6EE60',
  signout: '#E0203A',
} as const;

export const fonts = { regular: 'Geist_400Regular', medium: 'Geist_500Medium', semibold: 'Geist_600SemiBold', mono: 'GeistMono', monoMedium: 'GeistMono_500Medium' };
export const motion = { marker: 180, flip: 140, enter: 220, leave: 160, drop: 240, undo: 5000, done: 3000 };
export const geometry = { gutter: 20, island: 54, islandGap: 8, slot: 42, safeGap: 12, touch: 44 };
