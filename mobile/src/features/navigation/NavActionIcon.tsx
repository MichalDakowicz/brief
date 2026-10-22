import { useLayoutEffect, useState } from 'react';
import { Animated, View } from 'react-native';
import { Icon, type IconName } from '../../ui/Icon';
import Svg, { Path } from 'react-native-svg';
import { navGlyphs } from './navGlyph';

const AnimatedPath = Animated.createAnimatedComponent(Path);

export function NavActionIcon({ name, size, color, reduced }: { name: IconName; size: number; color: string; reduced: boolean | null }) {
  const [icons, setIcons] = useState({ active: name, previous: name, moving: false });
  const [progress] = useState(() => new Animated.Value(1));
  if (name !== icons.active) setIcons({ active: name, previous: icons.active, moving: true });
  const from = navGlyphs[icons.previous]; const to = navGlyphs[icons.active];
  useLayoutEffect(() => {
    progress.setValue(reduced === false ? 0 : 1);
    const animation = Animated.timing(progress, { toValue: 1, duration: reduced === false ? 140 : 0, useNativeDriver: false });
    animation.start(({ finished }) => { if (finished) setIcons(current => current.moving ? { ...current, moving: false } : current); });
    return () => animation.stop();
  }, [icons.active, progress, reduced]);
  if (!icons.moving || reduced !== false) return <Icon name={name} size={size} color={color} />;
  if (from && to) return <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    {to.map((stroke, index) => <AnimatedPath key={index} d={progress.interpolate({ inputRange: [0, 1], outputRange: [from[index]!.d, stroke.d] })} opacity={progress.interpolate({ inputRange: [0, 1], outputRange: [from[index]!.opacity, stroke.opacity] })} />)}
  </Svg>;
  return <View pointerEvents="none" style={{ width: size, height: size }}>
    <Animated.View style={{ position: 'absolute', opacity: progress.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }) }}><Icon name={icons.previous} size={size} color={color} /></Animated.View>
    <Animated.View style={{ opacity: progress }}><Icon name={icons.active} size={size} color={color} /></Animated.View>
  </View>;
}
