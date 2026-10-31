import { useEffect, useState } from 'react';
import { Animated, Easing, Platform } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { colors } from '../../design/tokens';
import { useReducedMotion } from '../../ui/useReducedMotion';

export type ProjectGlyphName = 'state' | 'kind' | 'days' | 'needs you' | 'on it' | 'back' | 'up next' | 'finished';
export function ProjectGlyph({ name, size = 16, color = colors.secondary }: { name: ProjectGlyphName; size?: number; color?: string }) {
  return <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    {name === 'state' ? <><Path d="M4 6h16M4 12h11M4 18h14" /></> :
      name === 'kind' ? <><Rect x={4} y={4} width={7} height={7} rx={1.5} /><Circle cx={16.5} cy={7.5} r={3.5} /><Path d="M4.5 20l3-5.5 3 5.5zM14 14l5 5M19 14l-5 5" /></> :
      name === 'days' ? <><Rect x={3.5} y={5} width={17} height={15} rx={3} /><Path d="M3.5 10h17M8 3v4M16 3v4" /></> :
      name === 'needs you' ? <><Circle cx={12} cy={12} r={8.5} /><Path d="M12 7.5v5.5M12 16.5h.01" /></> :
      name === 'on it' ? <><Path d="M12 3.5a8.5 8.5 0 0 1 8.5 8.5" /></> :
      name === 'back' ? <><Path d="M10 8L5 12l5 4M5 12h9a5 5 0 0 1 5 5v1" /></> :
      name === 'finished' ? <><Path d="M5 12.5l4.5 4.5L19 7.5" /></> : <Circle cx={12} cy={12} r={7.5} />}
  </Svg>;
}

export function ProjectSpinner({ size = 13 }: { size?: number }) {
  const reduced = useReducedMotion(); const [rotation] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (reduced !== false) return;
    const loop = Animated.loop(Animated.timing(rotation, { toValue: 1, duration: 1100, easing: Easing.linear, useNativeDriver: Platform.OS !== 'web' }));
    loop.start(); return () => { loop.stop(); rotation.setValue(0); };
  }, [reduced, rotation]);
  return <Animated.View style={{ transform: [{ rotate: rotation.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }}><ProjectGlyph name="on it" size={size} color={colors.live} /></Animated.View>;
}
