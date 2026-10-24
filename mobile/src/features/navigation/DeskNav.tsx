import { useEffect, useState } from 'react';
import { Animated, Easing, Platform } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { colors } from '../../design/tokens';
import { Icon } from '../../ui/Icon';
import { NavPressable } from './NavPressable';

type Props = { selected: boolean; paired: boolean; online: boolean; running: boolean; hidden: boolean; size: number; reduced: boolean | null; label: string; onPress: () => void; onLongPress: () => void };
export function DeskNav({ selected, paired, online, running, hidden, size, reduced, label, onPress, onLongPress }: Props) {
  const [rotation] = useState(() => new Animated.Value(0));
  const live = paired && online && running;
  useEffect(() => {
    if (!live || reduced !== false) return;
    const loop = Animated.loop(Animated.timing(rotation, { toValue: 1, duration: 1100, easing: Easing.linear, useNativeDriver: Platform.OS !== 'web' }));
    loop.start(); return () => { loop.stop(); rotation.setValue(0); };
  }, [live, reduced, rotation]);
  return <NavPressable disabled={hidden} accessibilityRole="tab" accessibilityLabel={label} aria-selected={selected} accessibilityState={{ selected }} onLongPress={onLongPress} onPress={onPress} style={({ pressed }) => ({
    width: 54, height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center',
    backgroundColor: pressed ? colors.pressed : selected ? colors.selected : colors.plate,
    borderWidth: 1, borderStyle: !paired || !online ? 'dashed' : 'solid',
    borderColor: paired && !online ? colors.offlineEdge : selected ? '#A3E6358C' : !paired ? colors.offlineEdge : colors.edge,
  })}>
    <Icon name="desk" size={size} color={paired && !online ? colors.quiet : selected ? colors.text : !paired ? colors.quiet : colors.secondary} />
    {live && <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 5, top: 5, width: 42, height: 42, transform: [{ rotate: rotation.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }}><Svg width={42} height={42} viewBox="0 0 28 28"><Path d="M14 1.5a12.5 12.5 0 0 1 12.5 12.5" fill="none" stroke={colors.live} strokeWidth={1.4} strokeLinecap="round" /></Svg></Animated.View>}
  </NavPressable>;
}
