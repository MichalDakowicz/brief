import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, PanResponder, Platform, StyleSheet, View } from 'react-native';
import { colors } from '../design/tokens';
import { Text } from './Text';
import { Icon } from './Icon';
import { ToastButtons } from './ToastButtons';
import { ToastGlyph } from './ToastGlyph';
import { ToastMessage } from './ToastMessage';
import { useReducedMotion } from './useReducedMotion';
import { useAppActive } from './useAppActive';
import type { ToastEntry, ToastAction as Action } from './toastQueue';
import { ToastClock } from './toastClock';

export function ToastView({ toast, bottom, onAction, covered }: { toast: ToastEntry; bottom: number; onAction: (id: number, action: Action) => void; covered: boolean }) {
  const reduced = useReducedMotion() !== false;
  const active = useAppActive();
  const target = useRef<React.ComponentRef<typeof View>>(null);
  const [hint, setHint] = useState('');
  useEffect(() => { if (!hint) return; const timer = setTimeout(() => setHint(''), 1400); return () => clearTimeout(timer); }, [hint]);
  const [arrival] = useState(() => new Animated.Value(0));
  const [swipe] = useState(() => new Animated.ValueXY());
  useEffect(() => { Animated.timing(arrival, { toValue: 1, duration: reduced ? 120 : 200, easing: Easing.bezier(.2, .7, .3, 1), useNativeDriver: false }).start(); }, [arrival, reduced]);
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
    if (Platform.OS !== 'web' || covered) return;
    const node = target.current as unknown as HTMLElement;
    const key = (event: KeyboardEvent) => { if (event.key === 'Escape') { event.preventDefault(); leave(); } };
    const focus = () => setPaused(true);
    const blur = (event: FocusEvent) => { if (!node.contains(event.relatedTarget as Node | null)) setPaused(false); };
    node.addEventListener('keydown', key); node.addEventListener('focusin', focus); node.addEventListener('focusout', blur);
    return () => { node.removeEventListener('keydown', key); node.removeEventListener('focusin', focus); node.removeEventListener('focusout', blur); };
  }, [covered, leave]);
  useEffect(() => {
    if (!active || covered || paused || screenReader === null || toast.tone === 'error' || toast.tone === 'waiting' || toast.tone === 'update' || screenReader && toast.tone === 'undo') return;
    const duration = clock.remaining; clock.resume(performance.now());
    Animated.timing(drain, { toValue: 0, duration, easing: Easing.linear, useNativeDriver: false }).start();
    let exit: Animated.CompositeAnimation | undefined;
    const timer = setTimeout(() => {
      exit = Animated.timing(arrival, { toValue: 0, duration: reduced ? 100 : 160, useNativeDriver: false });
      exit.start(({ finished }) => { if (finished) settle(); });
    }, duration);
    return () => { clearTimeout(timer); drain.stopAnimation(); clock.pause(performance.now()); if (exit) { exit.stop(); arrival.setValue(1); } };
  }, [active, covered, paused, toast.tone, drain, arrival, clock, reduced, settle, screenReader]);
  useEffect(() => () => { arrival.stopAnimation(); swipe.stopAnimation(); }, [arrival, swipe]);
  const resetSwipe = useCallback(() => { setPaused(false); Animated.timing(swipe, { toValue: { x: 0, y: 0 }, duration: reduced ? 0 : 160, useNativeDriver: false }).start(); }, [reduced, swipe]);
  // PanResponder stores callbacks until a gesture; it does not invoke them during render.
  // eslint-disable-next-line react-hooks/refs
  const pan = useMemo(() => PanResponder.create({ onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 10 || g.dy > 10, onPanResponderGrant: () => setPaused(true), onPanResponderMove: (_, g) => { swipe.setValue({ x: g.dx, y: Math.max(0, g.dy) }); }, onPanResponderRelease: (_, g) => { if (Math.abs(g.dx) > 44 || g.dy > 36) leave(); else resetSwipe(); }, onPanResponderTerminate: resetSwipe }), [leave, resetSwipe, swipe]);
  const persistent = ['error', 'waiting', 'update'].includes(toast.tone ?? 'done');
  return <Animated.View pointerEvents={covered ? 'none' : 'auto'} accessibilityElementsHidden={covered} importantForAccessibility={covered ? 'no-hide-descendants' : 'auto'} style={{ display: covered ? 'none' : 'flex', position: 'absolute', alignSelf: 'center', width: '100%', maxWidth: 310, bottom, opacity: arrival, zIndex: 100, transform: [{ translateX: swipe.x }, { translateY: Animated.add(swipe.y, arrival.interpolate({ inputRange: [0, 1], outputRange: reduced ? [0, 0] : [8, 0] })) }] }}>{!!hint && <View pointerEvents="none" style={{ position: 'absolute', bottom: '100%', marginBottom: 12, right: 0, padding: 8, borderRadius: 10, backgroundColor: colors.raised }}><Text size={13}>{hint}</Text></View>}<View ref={target} {...pan.panHandlers} onTouchStart={() => setPaused(true)} onTouchEnd={() => setPaused(false)} onTouchCancel={() => setPaused(false)} onAccessibilityEscape={leave} accessibilityActions={[{ name: 'dismiss', label: 'dismiss' }]} onAccessibilityAction={event => { if (event.nativeEvent.actionName === 'dismiss') leave(); }} style={styles.toast}>
    {toast.tone === 'error' || toast.tone === 'waiting' || toast.tone === 'update' ? <ToastGlyph kind={toast.tone === 'waiting' ? 'question' : toast.tone} color={toast.tone === 'error' ? colors.rose : toast.tone === 'waiting' ? colors.amber : colors.secondary} /> : <Icon name={toast.icon ?? (toast.tone === 'undo' ? 'projects' : 'check')} size={18} color={toast.tone === 'undo' ? colors.secondary : colors.live} />}
    <ToastMessage toast={toast} onDismiss={leave} /><ToastButtons toast={toast} hint={setHint} pause={setPaused} action={action => onAction(toast.id, action)} />
    {!persistent && <View pointerEvents="none" style={{ position: 'absolute', bottom: 0, left: 20, right: 20, height: 2, overflow: 'hidden' }}><Animated.View style={{ height: 2, width: '100%', transformOrigin: 'left', transform: [{ scaleX: drain }], backgroundColor: colors.live, opacity: .8 }} /></View>}
  </View></Animated.View>;
}
const styles = StyleSheet.create({ toast: { alignSelf: 'center', width: '100%', minHeight: 44, paddingLeft: 14, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.raised, borderWidth: 1, borderColor: colors.edge, borderRadius: 24, overflow: 'hidden' } });
