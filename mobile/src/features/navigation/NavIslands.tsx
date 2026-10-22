import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Keyboard, Platform, Pressable, View, useWindowDimensions } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, geometry } from '../../design/tokens';
import { Icon, type IconName } from '../../ui/Icon';
import { Text } from '../../ui/Text';
import { useReducedMotion } from '../../ui/useReducedMotion';
import { useUI } from '../../ui/UIProvider';
import { useNavigation } from './Navigation';
import { useData } from '../data/DataProvider';
import { isOnline } from '../../lib/model';

export function NavIslands({ raw, sort, action }: { raw: boolean; sort: number; action: () => void }) {
  const nav = useNavigation(); const store = useData(); const { data, error } = store; const insets = useSafeAreaInsets(); const reduced = useReducedMotion(); const { fontScale } = useWindowDimensions();
  const { navHidden, menu } = useUI();
  const [keyboard, setKeyboard] = useState(false); const [label, setLabel] = useState<string>();
  const [marker] = useState(() => new Animated.Value(0)); const [slide] = useState(() => new Animated.Value(0)); const [rotation] = useState(() => new Animated.Value(0));
  const screen = nav.route.screen;
  const roots = ['dump', 'projects', 'inbox', 'chats'] as const;
  const activeRoot = screen === 'project' ? 'projects' : screen;
  const index = roots.findIndex(item => item === activeRoot);
  const hidden = navHidden || keyboard || ['chat', 'new-chat', 'settings', 'search'].includes(screen);
  const pc = data.pcs.find(p => p.id === data.user_settings[0]?.selected_pc_id) ?? data.pcs[0];
  const pcChats = data.chats.filter(c => c.pc_id === pc?.id);
  const running = pcChats.some(c => c.state === 'running'); const waitingCount = pcChats.filter(c => c.state === 'needs_you').length;
  const waiting = data.chats.some(c => c.state === 'needs_you'); const unread = data.chats.some(c => c.debrief && !c.debrief_read_at);
  const inboxWaiting = data.briefs.some(b => b.state === 'blocked' && !b.archived) || data.questions.some(q => !q.answered_at && !q.dismissed_at);
  const detail = screen === 'brief' || screen === 'project';
  const actionIcon: IconName = detail ? 'back' : screen === 'dump' ? raw ? 'raw' : 'normal' : screen === 'inbox' ? ['sort', 'sortUp', 'sortKind'][sort] as IconName : screen === 'projects' ? 'newProject' : screen === 'chats' ? 'newChat' : 'pair';
  const actionLabel = detail ? 'back' : screen === 'dump' ? raw ? 'raw · switch to normal' : 'normal · switch to raw' : screen === 'inbox' ? ['newest first', 'oldest first', 'by type'][sort]! : screen === 'projects' ? 'new project' : screen === 'chats' ? 'new chat' : 'pair a pc';
  const lastIcon = useRef(actionIcon);
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => setKeyboard(true)); const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboard(false));
    return () => { show.remove(); hide.remove(); };
  }, []);
  useEffect(() => { if (index >= 0) Animated.timing(marker, { toValue: index * geometry.slot, duration: reduced ? 0 : 180, easing: Easing.bezier(.2, .7, .3, 1), useNativeDriver: Platform.OS !== 'web' }).start(); }, [index, marker, reduced]);
  useEffect(() => { Animated.timing(slide, { toValue: hidden ? 110 + insets.bottom : 0, duration: reduced ? 0 : 220, useNativeDriver: Platform.OS !== 'web' }).start(); }, [hidden, insets.bottom, reduced, slide]);
  useEffect(() => {
    if (!running || reduced) return;
    const loop = Animated.loop(Animated.timing(rotation, { toValue: 1, duration: 1100, easing: Easing.linear, useNativeDriver: Platform.OS !== 'web' })); loop.start(); return () => { loop.stop(); rotation.setValue(0); };
  }, [running, reduced, rotation]);
  useEffect(() => {
    if (lastIcon.current === actionIcon) return;
    lastIcon.current = actionIcon;
    // The label names the new state for 1.4 seconds after a contextual flip.
    setLabel(actionLabel);
    const timer = setTimeout(() => setLabel(undefined), 1400); return () => clearTimeout(timer);
  }, [actionIcon, actionLabel]);
  const size = Math.min(24, 20 * fontScale);
  const round = { width: 54, height: 54, borderRadius: 27, alignItems: 'center' as const, justifyContent: 'center' as const };
  return <Animated.View pointerEvents={hidden ? 'none' : 'auto'} accessibilityElementsHidden={hidden} importantForAccessibility={hidden ? 'no-hide-descendants' : 'auto'} style={{ position: 'absolute', bottom: insets.bottom + 12, alignSelf: 'center', flexDirection: 'row', gap: 8, alignItems: 'center', transform: [{ translateY: slide }] }}>
    {!!label && <View pointerEvents="none" style={{ position: 'absolute', bottom: 64, left: 0, backgroundColor: colors.raised, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 99 }}><Text mono size={11}>{label}</Text></View>}
    <Pressable accessibilityRole="button" accessibilityLabel={actionLabel} onLongPress={() => setLabel(actionLabel)} onPressOut={() => { if (label) setTimeout(() => setLabel(undefined), 1400); }} onPress={action} style={({ pressed }) => [round, { backgroundColor: detail ? pressed ? colors.raised : colors.selected : colors.live, borderWidth: detail ? 1 : 0, borderColor: colors.edge, boxShadow: detail ? undefined : '0 4px 14px rgba(163,230,53,.3)' }]}><Icon name={actionIcon} size={size} color={detail ? colors.text : colors.ground} /></Pressable>
    <View style={{ width: 180, height: 54, padding: 5, borderRadius: 27, backgroundColor: colors.plate, borderWidth: 1, borderColor: colors.edge, flexDirection: 'row', alignItems: 'center' }}>
      {index >= 0 && <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 5, top: 5, width: 42, height: 42, borderRadius: 21, backgroundColor: colors.selected, borderWidth: 1, borderColor: '#A3E63559', transform: [{ translateX: marker }] }} />}
      {roots.map(root => <Pressable key={root} accessibilityRole="tab" accessibilityLabel={`${root}${root === 'inbox' && inboxWaiting ? ', something needs you' : root === 'chats' && waiting ? ', something needs you' : root === 'chats' && unread ? ', debrief not read' : ''}`} aria-selected={activeRoot === root} accessibilityState={{ selected: activeRoot === root }} onLongPress={() => setLabel(root)} onPress={() => nav.root({ screen: root })} style={({ pressed }) => ({ width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? colors.raised : 'transparent' })}>
        <Icon name={root} size={size} color={activeRoot === root ? colors.text : colors.secondary} />
        {(root === 'inbox' && inboxWaiting || root === 'chats' && (waiting || unread)) && <View style={{ position: 'absolute', right: 4, top: 4, height: 8, width: 8, borderRadius: 4, borderWidth: 2, borderColor: colors.plate, backgroundColor: root === 'inbox' || waiting ? colors.amber : colors.live }} />}
      </Pressable>)}
    </View>
    <Pressable accessibilityRole="tab" accessibilityLabel={`desk, ${pc?.name ?? 'no pc'}, ${isOnline(pc) ? 'online' : 'offline'}${waitingCount ? `, ${waitingCount} run waiting` : ''}`} aria-selected={screen === 'desk'} accessibilityState={{ selected: screen === 'desk' }} onLongPress={() => menu('your pcs', [...data.pcs.map(item => ({ label: item.name, detail: isOnline(item) ? 'online' : 'offline', action: () => { void store.mutate('user_settings', 'update', { user_id: store.userId, selected_pc_id: item.id }, 'user_id'); } })), { label: 'pair another pc', icon: 'pair', action: () => nav.root({ screen: 'desk', pair: true }) }])} onPress={() => nav.root({ screen: 'desk' })} style={({ pressed }) => [round, { backgroundColor: screen === 'desk' ? colors.selected : pressed ? colors.raised : colors.plate, borderWidth: 1, borderColor: !pc || !isOnline(pc) ? 'transparent' : screen === 'desk' ? '#A3E6358C' : colors.edge }]}>
      <Icon name="desk" size={size} color={pc && !isOnline(pc) ? colors.quiet : screen === 'desk' ? colors.text : colors.secondary} />
      {(!pc || !isOnline(pc)) && <Svg width={50} height={50} viewBox="0 0 50 50" style={{ position: 'absolute' }}><Circle cx={25} cy={25} r={23} fill="none" stroke={colors.quiet} strokeWidth={1.5} strokeDasharray="3 4" /></Svg>}
      {running && <Animated.View pointerEvents="none" style={{ position: 'absolute', inset: 3, transform: [{ rotate: rotation.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }}><Svg width={48} height={48} viewBox="0 0 48 48"><Path d="M24 2.5a21.5 21.5 0 0 1 21.5 21.5" fill="none" stroke={colors.live} strokeWidth={2} strokeLinecap="round" /></Svg></Animated.View>}
      {!!waitingCount && <View style={{ position: 'absolute', right: -2, top: -2, minWidth: 20, height: 20, paddingHorizontal: 4, borderRadius: 10, backgroundColor: colors.amber, borderWidth: 2, borderColor: colors.plate, alignItems: 'center', justifyContent: 'center' }}><Text mono size={10} color={colors.ground}>{waitingCount}</Text></View>}
    </Pressable>
    {!!error && <Pressable accessibilityRole="button" accessibilityLabel={`not syncing, ${error}`} onPress={() => setLabel(error)} style={{ position: 'absolute', right: 0, bottom: 64, borderRadius: 99, paddingHorizontal: 9, paddingVertical: 5, backgroundColor: colors.plate }}><Text mono size={9.5} color={colors.secondary}>not syncing</Text></Pressable>}
  </Animated.View>;
}
