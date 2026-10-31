import { useEffect, useState } from 'react';
import { Animated, Easing, Platform, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { colors } from '../../design/tokens';
import { useReducedMotion } from '../../ui/useReducedMotion';

export function ProjectRunProgress({ paused }: { paused: boolean }) {
  const reduced = useReducedMotion(); const [width, setWidth] = useState(0); const [sweep] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (paused || reduced !== false) return;
    const loop = Animated.loop(Animated.timing(sweep, { toValue: 1, duration: 1800, easing: Easing.linear, useNativeDriver: Platform.OS !== 'web' }));
    loop.start(); return () => { loop.stop(); sweep.setValue(0); };
  }, [paused, reduced, sweep]);
  return <View onLayout={event => setWidth(event.nativeEvent.layout.width)} style={{ position: 'absolute', left: 40, right: 10, bottom: 2, height: 2, borderRadius: 2, backgroundColor: colors.plate, overflow: 'hidden' }}>
    {paused ? <View style={{ flexDirection: 'row', gap: 4 }}>{Array.from({ length: Math.ceil(width / 10) }, (_, i) => <View key={i} style={{ height: 2, width: 6, backgroundColor: colors.edge }} />)}</View> : <Animated.View style={{ width: width * .4, height: 2, transform: [{ translateX: reduced !== false ? width * .3 : sweep.interpolate({ inputRange: [0, 1], outputRange: [-width * .4, width] }) }] }}><Svg width="100%" height={2}><Defs><LinearGradient id="sweep"><Stop offset="0" stopColor={colors.live} stopOpacity={0} /><Stop offset={0.5} stopColor={colors.live} /><Stop offset="1" stopColor={colors.live} stopOpacity={0} /></LinearGradient></Defs><Rect width="100%" height={2} fill="url(#sweep)" /></Svg></Animated.View>}
  </View>;
}
