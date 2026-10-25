import { Modal, Pressable, View, TextInput, StyleSheet, ScrollView, KeyboardAvoidingView, Platform, AccessibilityInfo, Animated, Easing, PanResponder, useWindowDimensions } from 'react-native';
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { colors } from '../design/tokens';
import { Text } from './Text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useReducedMotion } from './useReducedMotion';
import { useOverlay } from './OverlayContext';
import { useTextScale } from './DisplayPreferences';

const webSheets: HTMLElement[] = [];

export function Sheet({ title, children, onClose, capture = false, inset = 0, heading, dismiss = false, initialFocus, confirmation = false, onDismissStart }: { title: string; children: ReactNode; onClose: () => void; capture?: boolean; inset?: number; heading?: ReactNode; dismiss?: boolean; confirmation?: boolean; onDismissStart?: () => void; initialFocus?: React.RefObject<ComponentRef<typeof View> | ComponentRef<typeof TextInput> | null> }) {
  const insets = useSafeAreaInsets(); const reduced = useReducedMotion() !== false;
  useOverlay();
  const { width, height } = useWindowDimensions();
  const [panelHeight, setPanelHeight] = useState(height);
  const textScale = useTextScale();
  const [progress] = useState(() => new Animated.Value(0)); const [drag] = useState(() => new Animated.Value(0));
  const scrollTop = useRef(0);
  const touchStart = useRef<{ y: number; scroll: number } | null>(null);
  const panel = useRef<ComponentRef<typeof View>>(null); const closing = useRef(false);
  const mounted = useRef(false);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  const onCloseRef = useRef(onClose);
  const dismissStart = useRef(onDismissStart);
  useEffect(() => { dismissStart.current = onDismissStart; }, [onDismissStart]);
  const reducedRef = useRef(reduced);
  useEffect(() => { onCloseRef.current = onClose; }, [onClose]);
  useEffect(() => { reducedRef.current = reduced; }, [reduced]);
  const close = useCallback(() => {
    if (closing.current) return; closing.current = true; dismissStart.current?.();
    // A native layout/keyboard update can interrupt exit; dismissal still consumes it.
    Animated.timing(progress, { toValue: 0, duration: confirmation ? 160 : reducedRef.current ? 100 : 160, useNativeDriver: Platform.OS !== 'web' }).start(() => { if (mounted.current) onCloseRef.current(); });
  }, [confirmation, progress]);
  useEffect(() => { if (dismiss) close(); }, [dismiss, close]);
  useEffect(() => () => progress.stopAnimation(), [progress]);
  const enter = useCallback(() => {
    Animated.timing(progress, { toValue: 1, duration: confirmation ? 220 : reduced ? 150 : 220, easing: Easing.bezier(.2, .7, .3, 1), useNativeDriver: Platform.OS !== 'web' }).start();
  }, [confirmation, reduced, progress]);
  useEffect(() => { AccessibilityInfo.announceForAccessibility(title); if (Platform.OS === 'web') enter(); }, [title, enter]);
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const previous = document.activeElement as HTMLElement | null;
    const node = panel.current as unknown as HTMLElement;
    webSheets.push(node);
    const top = () => webSheets.at(-1) === node;
    const targets = () => Array.from(node.querySelectorAll<HTMLElement>('button, input, textarea, select, [tabindex]')).filter(element => element.tabIndex >= 0 && !element.hasAttribute('disabled') && element.getAttribute('aria-disabled') !== 'true' && !element.closest('[aria-hidden="true"]') && element.getClientRects().length > 0);
    const focus = () => { const preferred = initialFocus?.current as unknown as HTMLElement | null; (preferred && targets().includes(preferred) ? preferred : targets()[0] ?? node).focus(); };
    const timer = setTimeout(() => { if (top()) focus(); }, 0);
    const trap = (event: KeyboardEvent) => {
      if (!top()) return;
      if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close(); }
      if (event.key !== 'Tab') return;
      const focusable = targets(); const first = focusable[0]; const last = focusable.at(-1);
      if (!first) { event.preventDefault(); node.focus(); }
      else if (!node.contains(document.activeElement)) { event.preventDefault(); focus(); }
      else if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    };
    const contain = (event: FocusEvent) => { if (top() && !node.contains(event.target as Node)) focus(); };
    document.addEventListener('keydown', trap, true); document.addEventListener('focusin', contain);
    return () => {
      clearTimeout(timer); document.removeEventListener('keydown', trap, true); document.removeEventListener('focusin', contain);
      const wasTop = top(); webSheets.splice(webSheets.indexOf(node), 1);
      if (wasTop && previous?.isConnected && (!webSheets.length || webSheets.at(-1)!.contains(previous))) previous.focus();
    };
  }, [close, initialFocus]);
  // PanResponder registers these callbacks; it does not invoke close or read its refs during render.
  const pan = useMemo(() => {
    const reset = () => Animated.timing(drag, { toValue: 0, duration: reduced ? 0 : 160, useNativeDriver: false }).start();
    // eslint-disable-next-line react-hooks/refs
    return PanResponder.create({ onStartShouldSetPanResponderCapture: () => !confirmation, onPanResponderTerminationRequest: () => false, onStartShouldSetPanResponder: () => !confirmation, onMoveShouldSetPanResponderCapture: (_, gesture) => confirmation && scrollTop.current <= 0 && gesture.dy > 8 && Math.abs(gesture.dx) < gesture.dy, onMoveShouldSetPanResponder: (_, gesture) => gesture.dy > 5 && Math.abs(gesture.dx) < gesture.dy, onPanResponderMove: (_, gesture) => drag.setValue(Math.max(0, gesture.dy)), onPanResponderRelease: (_, gesture) => { if (gesture.dy > (confirmation ? 44 : 70) || gesture.vy > .8) close(); else reset(); }, onPanResponderTerminate: reset });
  }, [close, confirmation, drag, reduced]);
  const headerPan = useMemo(() => {
    // eslint-disable-next-line react-hooks/refs
    return PanResponder.create({ onStartShouldSetPanResponder: () => true, onStartShouldSetPanResponderCapture: () => true, onPanResponderTerminationRequest: () => false, onPanResponderMove: (_, gesture) => drag.setValue(Math.max(0, gesture.dy)), onPanResponderRelease: (_, gesture) => { if (gesture.dy > 44 || gesture.vy > .8) close(); else Animated.timing(drag, { toValue: 0, duration: reduced ? 0 : 160, useNativeDriver: false }).start(); } });
  }, [close, drag, reduced]);
  return <Modal accessibilityLabel={title} transparent animationType="none" onRequestClose={close} onShow={() => { if (Platform.OS !== 'web') { enter(); if (initialFocus?.current) { initialFocus.current.focus(); AccessibilityInfo.sendAccessibilityEvent(initialFocus.current, 'focus'); } } }} visible statusBarTranslucent><KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.overlay}>
    <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: capture ? '#0000008C' : '#00000099', opacity: progress }]}><Pressable style={StyleSheet.absoluteFill} onPress={close} accessibilityLabel="keep" accessibilityRole="button" /></Animated.View>
    <Animated.View {...(confirmation ? pan.panHandlers : {})} onTouchStart={confirmation ? event => { touchStart.current = { y: event.nativeEvent.pageY, scroll: scrollTop.current }; } : undefined} onTouchEnd={confirmation ? event => { const start = touchStart.current; touchStart.current = null; if (start && start.scroll <= 0 && event.nativeEvent.pageY - start.y > 44) close(); } : undefined} onTouchCancel={() => { touchStart.current = null; }} onLayout={confirmation ? event => setPanelHeight(event.nativeEvent.layout.height) : undefined} ref={panel} tabIndex={Platform.OS === 'web' ? -1 : undefined} accessibilityViewIsModal accessibilityLabel={Platform.OS === 'web' ? undefined : title} style={[styles.panel, { alignSelf: 'center', width: (Platform.OS === 'web' ? Math.min(width, 430) : width) - inset * 2, marginBottom: inset, backgroundColor: capture ? colors.ground : colors.panel, borderColor: confirmation ? '#2C3036' : colors.edge, borderTopLeftRadius: capture ? 26 : 22, borderTopRightRadius: capture ? 26 : 22, paddingBottom: insets.bottom + 24, opacity: reduced ? progress : 1, transform: [{ translateY: Animated.add(drag, progress.interpolate({ inputRange: [0, 1], outputRange: reduced ? [0, 0] : [confirmation ? panelHeight : 240, 0] })) }] }]}>
      <View {...(confirmation ? headerPan.panHandlers : pan.panHandlers)} style={{ marginTop: confirmation ? -16 : -12 }}><View style={[styles.grabber, confirmation && { marginBottom: 12 }]} />{heading ?? <Text accessibilityRole="header" size={confirmation && textScale > 1.1 ? 22 / textScale : 17} weight="semibold" style={{ marginBottom: confirmation ? 8 : 18, lineHeight: confirmation ? textScale > 1.1 ? 26.4 : 20.4 : undefined }}>{title}</Text>}</View><ScrollView style={confirmation && Platform.OS === 'web' ? { marginHorizontal: -6, marginVertical: -6 } : undefined} onScroll={event => { scrollTop.current = event.nativeEvent.contentOffset.y; }} scrollEventThrottle={16} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: confirmation ? 0 : 12, padding: confirmation && Platform.OS === 'web' ? 6 : 0 }}>{children}</ScrollView>
    </Animated.View>
  </KeyboardAvoidingView></Modal>;
}
const styles = StyleSheet.create({ overlay: { flex: 1, justifyContent: 'flex-end' }, panel: { maxHeight: '90%', padding: 24, borderTopLeftRadius: 22, borderTopRightRadius: 22, borderTopWidth: 1, borderColor: colors.edge, backgroundColor: colors.panel }, grabber: { width: 36, height: 4, borderRadius: 2, backgroundColor: colors.edge, alignSelf: 'center', marginBottom: 22 } });
