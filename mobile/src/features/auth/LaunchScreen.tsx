import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Platform, Pressable } from 'react-native';
import { Logo } from '../../ui/Logo';
import { colors } from '../../design/tokens';

export function LaunchScreen({ done }: { done: () => void }) {
  const [rise] = useState(() => new Animated.Value(0));
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>; let finish: ReturnType<typeof setTimeout>; let active = true;
    void AccessibilityInfo.isReduceMotionEnabled().then(reduced => {
      if (!active) return;
      if (reduced) { done(); return; }
      timer = setTimeout(() => { Animated.timing(rise, { toValue: 1, duration: 450, useNativeDriver: Platform.OS !== 'web' }).start(); }, 6500);
      finish = setTimeout(done, 6950);
    });
    if (Platform.OS === 'web') window.addEventListener('keydown', done, { once: true });
    return () => { active = false; clearTimeout(timer); clearTimeout(finish); if (Platform.OS === 'web') window.removeEventListener('keydown', done); };
  }, [done, rise]);
  return <Pressable accessibilityRole="button" accessibilityLabel="skip launch animation" onPress={done} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.ground }}><Animated.View style={{ transform: [{ translateY: rise.interpolate({ inputRange: [0,1], outputRange: [0,-122] }) }, { scale: rise.interpolate({ inputRange: [0,1], outputRange: [1,.84] }) }] }}><Logo animate /></Animated.View></Pressable>;
}
