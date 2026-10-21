import { useEffect, useState } from 'react';
import { Animated, Easing, Pressable, View } from 'react-native';
import { colors } from '../design/tokens';
import { Text } from './Text';
import { useReducedMotion } from './useReducedMotion';

export function Segmented<T extends string>({ options, value, onChange, height = 36 }: { options: readonly T[]; value: T; onChange: (value: T) => void; height?: number }) {
  const [width, setWidth] = useState(0); const [marker] = useState(() => new Animated.Value(0)); const reduced = useReducedMotion();
  const index = options.indexOf(value); const slot = width ? (width - 8) / options.length : 0;
  useEffect(() => { Animated.timing(marker, { toValue: Math.max(0, index) * slot, duration: reduced ? 0 : 180, easing: Easing.bezier(.2, .7, .3, 1), useNativeDriver: false }).start(); }, [index, slot, marker, reduced]);
  return <View accessibilityRole="tablist" onLayout={event => setWidth(event.nativeEvent.layout.width)} style={{ minHeight: height, padding: 4, borderRadius: height / 2, borderWidth: 1, borderColor: colors.edge, backgroundColor: colors.plate, flexDirection: 'row' }}>
    {!!slot && <Animated.View pointerEvents="none" style={{ position: 'absolute', top: 3, bottom: 3, left: 3, width: slot, backgroundColor: colors.selected, borderRadius: height / 2, borderWidth: 1, borderColor: '#A3E63559', transform: [{ translateX: marker }] }} />}
    {options.map(option => <Pressable key={option} accessibilityRole="tab" accessibilityLabel={option} aria-selected={value === option} accessibilityState={{ selected: value === option }} onPress={() => onChange(option)} style={{ flex: 1, minWidth: 72, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 4 }}><Text mono size={12} color={value === option ? colors.text : colors.muted}>{option}</Text></Pressable>)}
  </View>;
}
