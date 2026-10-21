import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, View, Platform } from 'react-native';
import Svg, { G, Path } from 'react-native-svg';
import { colors } from '../design/tokens';
import { Text } from './Text';

const APath = Animated.createAnimatedComponent(Path);
export function Logo({ animate = false, waiting = false, size = 60 }: { animate?: boolean; waiting?: boolean; size?: number }) {
  const [progress] = useState(() => new Animated.Value(animate ? 0 : 1));
  const [word, setWord] = useState(animate ? '' : 'brief');
  const [caret] = useState(() => new Animated.Value(1));
  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    void AccessibilityInfo.isReduceMotionEnabled().then(reduced => {
      if (!animate || reduced) { progress.setValue(1); setWord('brief'); return; }
      Animated.timing(progress, { toValue: 1, duration: 3400, useNativeDriver: false }).start();
      [3450, 3500, 3730, 3780, 3890].forEach((delay, i) => timers.push(setTimeout(() => setWord('brief'.slice(0, i + 1)), delay)));
    });
    return () => { timers.forEach(clearTimeout); progress.stopAnimation(); };
  }, [animate, progress]);
  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([Animated.timing(caret, { toValue: 0, duration: waiting ? 265 : 530, useNativeDriver: Platform.OS !== 'web' }), Animated.timing(caret, { toValue: 1, duration: waiting ? 265 : 530, useNativeDriver: Platform.OS !== 'web' })]));
    loop.start(); return () => loop.stop();
  }, [waiting, caret]);
  return <View accessible accessibilityLabel="brief, catch it, brief it, ship it" style={{ alignItems: 'center', gap: 12 }}><Svg width={size} height={size} viewBox="0 0 120 120">
    <APath d="M84 12H20A8 8 0 0 0 12 20V100A8 8 0 0 0 20 108H100A8 8 0 0 0 108 100V36" fill="none" stroke={colors.text} strokeWidth={9} strokeLinejoin="round" strokeDasharray="360" strokeDashoffset={progress.interpolate({ inputRange: [0, .44, 1], outputRange: [360, 0, 0] })} />
    <G transform="translate(-56 50)"><Path d="M84 12H108V36" transform="rotate(45 108 12)" fill="none" stroke={colors.text} strokeWidth={9} /></G>
    <APath d="M62 79H88" fill="none" stroke={colors.text} strokeWidth={9} opacity={progress.interpolate({ inputRange: [0, .8, .85, 1], outputRange: [0, 0, 1, 1] })} />
  </Svg><View style={{ flexDirection: 'row', alignItems: 'center' }}><Text mono size={size * .56}>{word}</Text><Animated.View style={{ backgroundColor: colors.live, height: size * .5, width: 2, marginLeft: 3, opacity: caret }} /></View></View>;
}
