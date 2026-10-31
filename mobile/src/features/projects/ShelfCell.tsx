import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Easing, Platform, View } from 'react-native';
import type { ShelfFrame } from './shelfLayout';

type Point = { x: number; y: number };
export function ShelfCell({ children, frame, origin, folder = false, order = 0, visible, reduced, measure }: { children: ReactNode; frame: ShelfFrame; origin?: Point; folder?: boolean; order?: number; visible: boolean; reduced: boolean; measure: (height: number) => void }) {
  const target = visible ? frame : origin ?? frame;
  const [position] = useState(() => new Animated.ValueXY(target));
  const [scale] = useState(() => new Animated.Value(visible ? 1 : .58));
  const [opacity] = useState(() => new Animated.Value(visible ? 1 : 0));
  const [turn] = useState(() => new Animated.Value(visible ? 0 : [-7, 3, -2][Math.min(order, 2)]!));
  const previous = useRef(visible);
  const { x, y } = target; const originY = origin?.y; const hasOrigin = !!origin;
  useEffect(() => {
    const changed = previous.current !== visible; previous.current = visible;
    const native = Platform.OS !== 'web';
    const angle = visible ? 0 : [-7, 3, -2][Math.min(order, 2)]!;
    if (reduced) { position.setValue({ x, y }); scale.setValue(visible ? 1 : .58); opacity.setValue(visible ? 1 : 0); turn.setValue(angle); return; }
    const timing = (value: Animated.Value, toValue: number, duration = 360) => Animated.timing(value, { toValue, duration, easing: Easing.out(Easing.cubic), useNativeDriver: native });
    const fly = Animated.parallel([Animated.timing(position, { toValue: { x, y }, duration: 360, easing: Easing.out(Easing.cubic), useNativeDriver: native }), timing(scale, visible ? 1 : .58), timing(turn, angle)]);
    const animation = changed && hasOrigin ? Animated.sequence([
      Animated.delay(order * 70),
      ...(visible ? [timing(opacity, 1, 0), Animated.timing(position.y, { toValue: originY! - 24, duration: 120, useNativeDriver: native })] : []),
      fly,
      ...(!visible ? [timing(opacity, 0, 0)] : []),
    ]) : Animated.parallel([fly, timing(opacity, visible ? 1 : 0, 0)]);
    animation.start(); return () => animation.stop();
  }, [visible, reduced, x, y, originY, hasOrigin, order, position, scale, opacity, turn]);
  return <Animated.View pointerEvents={visible ? 'auto' : 'none'} accessibilityElementsHidden={!visible} importantForAccessibility={visible ? 'auto' : 'no-hide-descendants'} aria-hidden={!visible} style={{ position: 'absolute', left: 0, top: 0, width: frame.width, opacity, zIndex: folder ? 3 : origin ? 2 : 1, transformOrigin: 'top left', transform: [{ translateX: position.x }, { translateY: position.y }, { scale }, { rotate: turn.interpolate({ inputRange: [-10, 10], outputRange: ['-10deg', '10deg'] }) }] }}>
    <View onLayout={event => measure(event.nativeEvent.layout.height)}>{children}</View>
  </Animated.View>;
}
