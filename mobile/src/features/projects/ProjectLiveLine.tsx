import { useEffect, useState } from 'react';
import { Animated, Platform, Pressable, View } from 'react-native';
import { isOnline, type Chat, type PC } from '../../lib/model';
import { colors } from '../../design/tokens';
import { Text } from '../../ui/Text';
import { useReducedMotion } from '../../ui/useReducedMotion';
import { ProjectSpinner } from './ProjectGlyph';

export function ProjectLiveLine({ chats, pc, jump }: { chats: Chat[]; pc?: PC; jump: () => void }) {
  const [index, setIndex] = useState(0); const reduced = useReducedMotion();
  const [tick] = useState(() => new Animated.Value(1)); const [, setClock] = useState(0);
  useEffect(() => { const timer = setInterval(() => setClock(value => value + 1), 15000); return () => clearInterval(timer); }, []);
  const online = isOnline(pc); const chat = chats.length ? chats[index % chats.length] : undefined;
  useEffect(() => {
    if (!online || !chats.length) return;
    const timer = setInterval(() => setIndex(value => value + 1), 3200); return () => clearInterval(timer);
  }, [online, chats.length]);
  useEffect(() => {
    tick.setValue(reduced ? 1 : 0);
    const animation = Animated.sequence([Animated.timing(tick, { toValue: 1, duration: reduced ? 0 : 320, useNativeDriver: Platform.OS !== 'web' }), Animated.delay(2496), Animated.timing(tick, { toValue: reduced ? 1 : 0, duration: reduced ? 0 : 384, useNativeDriver: Platform.OS !== 'web' })]);
    animation.start(); return () => animation.stop();
  }, [index, reduced, tick]);
  const status = !pc ? 'no pc paired' : !online ? `${pc.name} is offline · sends wait for it` : chat?.step ?? (chat ? 'on it' : `${pc.name} ready · nothing running`);
  return <Pressable disabled={!online || !chat} accessibilityRole={online && chat ? "button" : "text"} accessibilityLabel={`${online && chat ? `${chat.agent}, ` : ''}${status}${online && chat ? ', jump to on it' : ''}`} onPress={jump} style={{ minHeight: 36, borderRadius: 99, borderWidth: 1, borderColor: colors.line, flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 13, paddingRight: 6, overflow: 'hidden' }}>
    {online && chat ? <ProjectSpinner /> : <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: online ? colors.live : 'transparent', borderWidth: online ? 0 : 1.5, borderColor: colors.quiet }} />}
    {online && chat && <Text mono size={12} color={colors.live}>{chat.agent}</Text>}
    <Animated.View style={{ flex: 1, opacity: online && chat ? tick : 1, transform: [{ translateY: online && chat ? tick.interpolate({ inputRange: [0, 1], outputRange: [5, 0] }) : 0 }] }}><Text mono size={12} color={online ? colors.secondary : colors.muted} numberOfLines={1} accessibilityLiveRegion="polite">{status}</Text></Animated.View>
    {online && chats.length > 1 && <View style={{ flexDirection: 'row', gap: 4, paddingLeft: 4, paddingRight: 8 }}>{chats.map((item, i) => <View key={item.id} style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: i === index % chats.length ? colors.live : colors.edge }} />)}</View>}
  </Pressable>;
}
