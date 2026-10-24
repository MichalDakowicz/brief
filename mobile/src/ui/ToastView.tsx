import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, PanResponder, Pressable, StyleSheet, View } from 'react-native';
import { colors } from '../design/tokens';
import { Text } from './Text';
import { Icon, type IconName } from './Icon';
import { useReducedMotion } from './useReducedMotion';
import { useAppActive } from './useAppActive';
import type { ToastEntry, ToastAction as Action } from './toastQueue';
import { ToastClock } from './toastClock';

export function ToastView({ toast, bottom, onAction, covered }: { toast: ToastEntry; bottom: number; onAction: (id: number, action: Action) => void; covered: boolean }) {
  const reduced = useReducedMotion() !== false;
  const active = useAppActive();
  const [hint, setHint] = useState('');
  useEffect(() => { if (!hint) return; const timer = setTimeout(() => setHint(''), 1400); return () => clearTimeout(timer); }, [hint]);
  const [arrival] = useState(() => new Animated.Value(0));
  const [swipe] = useState(() => new Animated.ValueXY());
  useEffect(() => { Animated.timing(arrival, { toValue: 1, duration: reduced ? 120 : 200, useNativeDriver: false }).start(); }, [arrival, reduced]);
  const [drain] = useState(() => new Animated.Value(1));
  const [paused, setPaused] = useState(false);
  const [screenReader, setScreenReader] = useState<boolean | null>(null);
  const [clock] = useState(() => new ToastClock(toast.duration ?? (toast.tone === 'undo' ? 5000 : 3000)));
  const closing = useRef(false);
  const announced = useRef(false);
  useEffect(() => { if (active && !covered && !announced.current) { announced.current = true; AccessibilityInfo.announceForAccessibility(toast.text); } }, [active, covered, toast.text]);
  const settle = useCallback(() => onAction(toast.id, 'commit'), [toast.id, onAction]);
  useEffect(() => { let active = true; void AccessibilityInfo.isScreenReaderEnabled().then(value => { if (active) setScreenReader(value); }); const subscription = AccessibilityInfo.addEventListener('screenReaderChanged', setScreenReader); return () => { active = false; subscription.remove(); }; }, []);
  const leave = useCallback(() => {
    if (closing.current) return;
    closing.current = true;
    Animated.timing(arrival, { toValue: 0, duration: reduced ? 100 : 160, useNativeDriver: false }).start(({ finished }) => { if (finished) settle(); });
  }, [arrival, reduced, settle]);
  useEffect(() => {
    if (!active || covered || paused || screenReader === null || toast.tone === 'error' || toast.tone === 'waiting' || screenReader && toast.tone === 'undo') return;
    const duration = clock.remaining; clock.resume(performance.now());
    Animated.timing(drain, { toValue: 0, duration, useNativeDriver: false }).start();
    let exit: Animated.CompositeAnimation | undefined;
    const timer = setTimeout(() => {
      exit = Animated.timing(arrival, { toValue: 0, duration: reduced ? 100 : 160, useNativeDriver: false });
      exit.start(({ finished }) => { if (finished) settle(); });
    }, duration);
    return () => { clearTimeout(timer); drain.stopAnimation(); clock.pause(performance.now()); if (exit) { exit.stop(); arrival.setValue(1); } };
  }, [active, covered, paused, toast.tone, drain, arrival, clock, reduced, settle, screenReader]);
  useEffect(() => () => { arrival.stopAnimation(); swipe.stopAnimation(); }, [arrival, swipe]);
  const resetSwipe = () => { setPaused(false); Animated.timing(swipe, { toValue: { x: 0, y: 0 }, duration: reduced ? 0 : 160, useNativeDriver: false }).start(); };
  // PanResponder stores callbacks until a gesture; it does not invoke them during render.
  // eslint-disable-next-line react-hooks/refs
  const pan = PanResponder.create({ onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 10 || g.dy > 10, onPanResponderGrant: () => setPaused(true), onPanResponderMove: (_, g) => { swipe.setValue({ x: g.dx, y: Math.max(0, g.dy) }); }, onPanResponderRelease: (_, g) => { if (Math.abs(g.dx) > 60 || g.dy > 40) leave(); else resetSwipe(); }, onPanResponderTerminate: resetSwipe });
  return <Animated.View pointerEvents={covered ? 'none' : 'auto'} accessibilityElementsHidden={covered} importantForAccessibility={covered ? 'no-hide-descendants' : 'auto'} style={{ display: covered ? 'none' : 'flex', position: 'absolute', alignSelf: 'center', width: '100%', maxWidth: 304, bottom, opacity: arrival, zIndex: 100, transform: [{ translateX: swipe.x }, { translateY: Animated.add(swipe.y, arrival.interpolate({ inputRange: [0, 1], outputRange: reduced ? [0, 0] : [8, 0] })) }] }}>{!!hint && <View pointerEvents="none" style={{ position: 'absolute', bottom: 52, right: 4, padding: 8, borderRadius: 10, backgroundColor: colors.raised }}><Text size={13}>{hint}</Text></View>}<Pressable {...pan.panHandlers} onPressIn={() => setPaused(true)} onPressOut={() => setPaused(false)} style={[styles.toast, { position: 'relative' }]} accessibilityLiveRegion="polite"><Icon name={toast.tone === 'error' ? 'offline' : toast.tone === 'waiting' ? 'question' : 'check'} size={18} color={toast.tone === 'error' ? colors.rose : toast.tone === 'waiting' ? colors.amber : colors.live} /><Text size={14} style={{ flex: 1 }}>{toast.text}</Text>
    {toast.undo && <ToastAction name="undo" label="undo" onLongPress={() => setHint('undo')} onPress={() => onAction(toast.id, 'undo')} />}{toast.retry && <ToastAction name="right" label="retry" onLongPress={() => setHint('retry')} onPress={() => onAction(toast.id, 'retry')} />}<ToastAction name="close" label="dismiss" onLongPress={() => setHint('dismiss')} onPress={leave} />
    {toast.tone === 'undo' && <Animated.View style={{ position: 'absolute', bottom: 0, left: 18, height: 2, width: drain.interpolate({ inputRange: [0, 1], outputRange: ['0%', '85%'] }), backgroundColor: colors.live }} />}
  </Pressable></Animated.View>;
}
function ToastAction({ name, label, onPress, onLongPress }: { name: IconName; label: string; onPress: () => void; onLongPress: () => void }) { return <Pressable accessibilityRole="button" accessibilityLabel={label} hitSlop={6} onPress={onPress} onLongPress={onLongPress} style={{ width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' }}><Icon name={name} size={18} /></Pressable>; }
const styles = StyleSheet.create({ toast: { alignSelf: 'center', width: '100%', minHeight: 44, paddingLeft: 14, paddingRight: 4, flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.raised, borderWidth: 1, borderColor: colors.edge, borderRadius: 24, overflow: 'hidden' } });
