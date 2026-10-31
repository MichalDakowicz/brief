import { useEffect, useState } from 'react';
import { Animated, Easing, Platform, View } from 'react-native';
import { colors } from '../../design/tokens';
import { Text } from '../../ui/Text';

export function NavWaitingCount({ count, reduced }: { count: number; reduced: boolean | null }) {
  const [pulse] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (reduced !== false) return;
    const loop = Animated.loop(Animated.timing(pulse, { toValue: 1, duration: 1600, easing: Easing.out(Easing.ease), useNativeDriver: Platform.OS !== 'web' }));
    loop.start(); return () => { loop.stop(); pulse.setValue(0); };
  }, [pulse, reduced]);
  return <View pointerEvents="none" style={{ position: 'absolute', right: -2, top: -2, minWidth: 17, height: 17, paddingHorizontal: 3, borderRadius: 9, borderWidth: 2, borderColor: colors.plate, backgroundColor: colors.amber, alignItems: 'center', justifyContent: 'center' }}>
    {reduced === false && <Animated.View style={{ position: 'absolute', inset: -2, borderRadius: 9, backgroundColor: colors.amber, opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [.55, 0] }), transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.67] }) }] }} />}
    <Text mono weight="semibold" size={9} maxFontSizeMultiplier={1.2} color={colors.ground}>{count}</Text>
  </View>;
}
