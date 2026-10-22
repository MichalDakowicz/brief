import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Keyboard, Platform, Pressable, View, useWindowDimensions } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, geometry } from '../../design/tokens';
import { Icon, type IconName } from '../../ui/Icon';
import { NavPressable } from './NavPressable';
import { NavActionIcon } from './NavActionIcon';
import { NavWaitingCount } from './NavWaitingCount';
import { useTextScale } from '../../ui/DisplayPreferences';
import { useNavLabel } from './useNavLabel';
import { Text } from '../../ui/Text';
import { useReducedMotion } from '../../ui/useReducedMotion';
import { useUI } from '../../ui/UIProvider';
import { useNavigation } from './Navigation';
import { useData } from '../data/DataProvider';
import { isOnline } from '../../lib/model';

export function NavIslands({ raw, sort, action }: { raw: boolean; sort: number; action: () => void }) {
  const nav = useNavigation(); const store = useData(); const { data, error } = store; const insets = useSafeAreaInsets(); const reduced = useReducedMotion(); const { fontScale } = useWindowDimensions();
  const { navHidden } = useUI(); const textScale = useTextScale();
  const [keyboard, setKeyboard] = useState(Keyboard.isVisible()); const { label, show: showLabel, dismiss: dismissLabel } = useNavLabel();
  const [marker] = useState(() => new Animated.Value(0)); const [slide] = useState(() => new Animated.Value(0)); const [rotation] = useState(() => new Animated.Value(0));
  const screen = nav.route.screen;
  const roots = ['dump', 'projects', 'inbox', 'chats'] as const;
  const activeRoot = screen === 'project' ? 'projects' : screen;
  const index = roots.findIndex(item => item === activeRoot);
  const hidden = navHidden || keyboard || ['chat', 'new-chat', 'settings', 'search'].includes(screen);
  const pc = data.pcs.find(p => p.id === data.user_settings[0]?.selected_pc_id) ?? data.pcs[0];
  const pcChats = data.chats.filter(c => c.pc_id === pc?.id);
  const running = pcChats.some(c => c.state === 'running'); const waitingCount = pcChats.filter(c => c.state === 'needs_you').length;
  const chatsWaiting = data.chats.filter(c => c.state === 'needs_you').length;
  const waiting = chatsWaiting > 0; const unread = data.chats.some(c => c.debrief && !c.debrief_read_at);
  const inboxWaiting = data.briefs.some(b => b.state === 'blocked' && !b.archived) || data.questions.some(q => !q.answered_at && !q.dismissed_at);
  const detail = screen === 'brief' || screen === 'project';
  const actionIcon: IconName = detail ? 'back' : screen === 'dump' ? raw ? 'raw' : 'normal' : screen === 'inbox' ? ['sort', 'sortUp', 'sortKind'][sort] as IconName : screen === 'projects' ? 'newProject' : screen === 'chats' || screen === 'desk' && pc ? 'newChat' : 'pair';
  const actionLabel = detail ? 'back' : screen === 'dump' ? raw ? 'raw · switch to normal' : 'normal · switch to raw' : screen === 'inbox' ? ['newest first', 'oldest first', 'by type'][sort]! : screen === 'projects' ? 'new project' : screen === 'chats' || screen === 'desk' && pc ? 'new chat' : 'pair a pc';
  const lastIcon = useRef(actionIcon);
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => setKeyboard(true)); const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboard(false));
    return () => { show.remove(); hide.remove(); };
  }, []);
  useEffect(() => { if (index >= 0) Animated.timing(marker, { toValue: index * geometry.slot, duration: reduced === false ? 180 : 0, easing: Easing.bezier(.2, .7, .3, 1), useNativeDriver: Platform.OS !== 'web' }).start(); }, [index, marker, reduced]);
  useEffect(() => { Animated.timing(slide, { toValue: hidden ? 110 + insets.bottom : 0, duration: reduced === false ? 220 : 0, useNativeDriver: Platform.OS !== 'web' }).start(); }, [hidden, insets.bottom, reduced, slide]);
  useEffect(() => {
    if (!running || reduced !== false) return;
    const loop = Animated.loop(Animated.timing(rotation, { toValue: 1, duration: 1100, easing: Easing.linear, useNativeDriver: Platform.OS !== 'web' })); loop.start(); return () => { loop.stop(); rotation.setValue(0); };
  }, [running, reduced, rotation]);
  useEffect(() => {
    if (lastIcon.current === actionIcon) return;
    lastIcon.current = actionIcon;
    showLabel({ text: screen === 'dump' ? raw ? 'raw' : 'normal' : actionLabel, detail: screen === 'dump' ? raw ? 'one line · one entry' : 'one thought, then notes' : screen === 'inbox' && sort === 2 ? 'your kind order' : undefined, center: 27 });
  }, [actionIcon, actionLabel, raw, screen, showLabel, sort]);
  useEffect(() => { dismissLabel(); }, [screen, hidden, dismissLabel]);
  const size = Math.min(24, 20 * fontScale * textScale);
  const round = { width: 54, height: 54, borderRadius: 27, alignItems: 'center' as const, justifyContent: 'center' as const };
  return <Animated.View aria-hidden={hidden} pointerEvents={hidden ? 'none' : 'auto'} accessibilityElementsHidden={hidden} importantForAccessibility={hidden ? 'no-hide-descendants' : 'auto'} style={{ position: 'absolute', bottom: insets.bottom + 12, alignSelf: 'center', flexDirection: 'row', gap: 8, alignItems: 'center', transform: [{ translateY: slide }] }}>
    {!!label && <View pointerEvents="none" accessibilityLiveRegion="polite" style={{ position: 'absolute', bottom: 64, left: Math.max(0, Math.min(124, label.center - 90)), width: 180, alignItems: 'center' }}><View style={{ backgroundColor: colors.raised, paddingHorizontal: 9, paddingVertical: 5, borderRadius: 10, gap: 3 }}><Text size={13} weight="medium">{label.text}</Text>{label.detail && <Text mono muted size={10}>{label.detail}</Text>}</View></View>}
    <NavPressable disabled={hidden} accessibilityRole="button" accessibilityLabel={actionLabel} onLongPress={() => showLabel({ text: actionLabel, center: 27 })} onPress={action} style={({ pressed }) => [round, { backgroundColor: detail ? pressed ? colors.raised : colors.selected : colors.live, borderWidth: detail ? 1 : 0, borderColor: colors.edge, boxShadow: detail ? undefined : '0 4px 14px rgba(163,230,53,.3)' }]}><NavActionIcon name={actionIcon} size={size} color={detail ? colors.text : colors.ground} reduced={reduced} /></NavPressable>
    <View style={{ width: 180, height: 54, padding: 5, borderRadius: 27, backgroundColor: colors.plate, borderWidth: 1, borderColor: colors.edge, flexDirection: 'row', alignItems: 'center' }}>
      {index >= 0 && <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 5, top: 5, width: 42, height: 42, borderRadius: 21, backgroundColor: colors.selected, borderWidth: 1, borderColor: '#A3E63559', transform: [{ translateX: marker }] }} />}
      {roots.map((root, slot) => <NavPressable disabled={hidden} key={root} accessibilityRole="tab" accessibilityLabel={`${root}${root === 'inbox' && inboxWaiting ? ', something needs you' : root === 'chats' && waiting ? `, ${chatsWaiting} need you` : root === 'chats' && unread ? ', debrief not read' : ''}`} aria-selected={activeRoot === root} accessibilityState={{ selected: activeRoot === root }} onLongPress={() => showLabel({ text: root, center: 88 + slot * 42 })} onPress={() => nav.selectTab(root)} style={({ pressed }) => ({ width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? colors.raised : 'transparent' })}>
        <Icon name={root} size={size} color={activeRoot === root ? colors.text : colors.secondary} />
        {root === 'chats' && waiting ? <NavWaitingCount count={chatsWaiting} reduced={reduced} /> : (root === 'inbox' && inboxWaiting || root === 'chats' && unread) && <View style={{ position: 'absolute', right: 4, top: 4, height: 8, width: 8, borderRadius: 4, borderWidth: 2, borderColor: colors.plate, backgroundColor: root === 'inbox' ? colors.amber : colors.live }} />}
      </NavPressable>)}
    </View>
    <NavPressable disabled={hidden} accessibilityRole="tab" accessibilityLabel={`desk, ${pc?.name ?? 'no pc'}, ${isOnline(pc) ? 'online' : 'offline'}${waitingCount ? `, ${waitingCount} run waiting` : ''}`} aria-selected={screen === 'desk'} accessibilityState={{ selected: screen === 'desk' }} onLongPress={() => showLabel({ text: pc?.name ?? 'desk', detail: !pc ? 'no pc paired' : `${isOnline(pc) ? 'online' : 'offline'}${running ? ' · running' : ''}${waitingCount ? ` · ${waitingCount} waiting` : ''}`, center: 277 })} onPress={() => nav.selectTab('desk')} style={({ pressed }) => [round, { backgroundColor: screen === 'desk' ? colors.selected : pressed ? colors.raised : colors.plate, borderWidth: 1, borderColor: !pc || !isOnline(pc) ? 'transparent' : screen === 'desk' ? '#A3E6358C' : colors.edge }]}>
      <Icon name="desk" size={size} color={pc && !isOnline(pc) ? colors.quiet : screen === 'desk' ? colors.text : colors.secondary} />
      {(!pc || !isOnline(pc)) && <Svg width={50} height={50} viewBox="0 0 50 50" style={{ position: 'absolute' }}><Circle cx={25} cy={25} r={23} fill="none" stroke={colors.quiet} strokeWidth={1.5} strokeDasharray="3 4" /></Svg>}
      {running && <Animated.View pointerEvents="none" style={{ position: 'absolute', inset: 3, transform: [{ rotate: rotation.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }}><Svg width={48} height={48} viewBox="0 0 48 48"><Path d="M24 2.5a21.5 21.5 0 0 1 21.5 21.5" fill="none" stroke={colors.live} strokeWidth={2} strokeLinecap="round" /></Svg></Animated.View>}
      {!!waitingCount && <View style={{ position: 'absolute', right: -2, top: -2, minWidth: 20, height: 20, paddingHorizontal: 4, borderRadius: 10, backgroundColor: colors.amber, borderWidth: 2, borderColor: colors.plate, alignItems: 'center', justifyContent: 'center' }}><Text mono size={10} color={colors.ground}>{waitingCount}</Text></View>}
    </NavPressable>
    {!!error && <Pressable disabled={hidden} accessibilityRole="button" accessibilityLabel={`not syncing, ${error}`} onPress={() => showLabel({ text: error, center: 277 })} style={{ position: 'absolute', right: 0, bottom: 64, borderRadius: 99, paddingHorizontal: 9, paddingVertical: 5, backgroundColor: colors.plate }}><Text mono size={9.5} color={colors.secondary}>not syncing</Text></Pressable>}
  </Animated.View>;
}
