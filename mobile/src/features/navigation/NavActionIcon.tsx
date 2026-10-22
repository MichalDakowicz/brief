import { useLayoutEffect, useState } from 'react';
import { Animated, Platform, View } from 'react-native';
import { Icon, type IconName } from '../../ui/Icon';

export function NavActionIcon({ name, size, color, reduced }: { name: IconName; size: number; color: string; reduced: boolean | null }) {
  const [icons, setIcons] = useState({ active: name, previous: name });
  const [progress] = useState(() => new Animated.Value(1));
  if (name !== icons.active) setIcons({ active: name, previous: icons.active });
  useLayoutEffect(() => {
    progress.setValue(reduced === false ? 0 : 1);
    const animation = Animated.timing(progress, { toValue: 1, duration: reduced === false ? 140 : 0, useNativeDriver: Platform.OS !== 'web' });
    animation.start();
    return () => animation.stop();
  }, [icons, progress, reduced]);
  return <View pointerEvents="none" style={{ width: size, height: size }}>
    <Animated.View style={{ position: 'absolute', opacity: progress.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }) }}><Icon name={icons.previous} size={size} color={color} /></Animated.View>
    <Animated.View style={{ opacity: progress }}><Icon name={icons.active} size={size} color={color} /></Animated.View>
  </View>;
}
