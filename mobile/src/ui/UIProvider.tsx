import { createContext, useCallback, useContext, useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, Dimensions, Keyboard, PanResponder, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../design/tokens';
import { Sheet } from './Sheet';
import { Text } from './Text';
import { Button } from './Button';
import { useReducedMotion } from './useReducedMotion';
import { Icon, type IconName } from './Icon';
import { OverlayContext } from './OverlayContext';

type Toast = { text: string; scope?: string; duration?: number; tone?: 'done' | 'undo' | 'error' | 'waiting'; undo?: () => void; commit?: () => void; retry?: () => void };
type Confirm = { title: string; body: string; keep?: string; action?: string; signout?: boolean; resolve: (answer: boolean) => void };
export type MenuItem = { label: string; icon?: IconName; action: () => void; detail?: string; destructive?: boolean; disabled?: boolean };
type MenuHead = { subtitle?: string; icon?: IconName };
type UI = { toast: (t: Toast) => void; clearScope: (scope: string) => void; confirm: (options: Omit<Confirm, 'resolve'>) => Promise<boolean>; menu: (title: string, items: MenuItem[], head?: MenuHead) => void; hideMenu: () => void; setBottomEdge: (height: number) => void; navHidden: boolean; setNavHidden: (hidden: boolean) => void };
const UIContext = createContext<UI | null>(null);
export function UIProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<(Toast & { id: number })[]>([]);
  const [confirmation, setConfirmation] = useState<(Confirm & { id: number; answer?: boolean }) | null>(null);
  const pendingConfirm = useRef<Confirm | null>(null);
  const keepButton = useRef<ComponentRef<typeof View>>(null);
  const [menuState, setMenu] = useState<{ title: string; items: MenuItem[]; head?: MenuHead } | null>(null);
  const counter = useRef(0);
  const toastQueue = useRef<(Toast & { id: number })[]>([]);
  const insets = useSafeAreaInsets();
  const { fontScale } = useWindowDimensions();
  const [bottomEdge, setBottomEdge] = useState(insets.bottom + 66);
  const [keyboard, setKeyboard] = useState(0);
  const [navHidden, setNavHidden] = useState(false);
  const [overlayDepth, setOverlayDepth] = useState(0);
  const registerOverlay = useCallback(() => { setOverlayDepth(depth => depth + 1); return () => setOverlayDepth(depth => Math.max(0, depth - 1)); }, []);
  useEffect(() => { const show = Keyboard.addListener('keyboardDidShow', event => setKeyboard(Math.max(0, Dimensions.get('window').height - event.endCoordinates.screenY))); const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboard(0)); return () => { show.remove(); hide.remove(); }; }, []);
  const toast = useCallback((value: Toast) => {
    const old = toastQueue.current;
    const next = [...old.filter(t => !(t.tone === 'undo' && value.tone === 'undo')), { ...value, id: ++counter.current }].slice(-2);
    // Eviction settles pending work outside React's state updater.
    old.filter(t => !next.some(n => n.id === t.id)).forEach(t => t.commit?.());
    toastQueue.current = next; setToasts(next);
  }, []);
  const dismiss = useCallback((id: number) => { toastQueue.current = toastQueue.current.filter(t => t.id !== id); setToasts(toastQueue.current); }, []);
  const clearScope = useCallback((scope: string) => { toastQueue.current = toastQueue.current.filter(t => t.scope !== scope); setToasts(toastQueue.current); }, []);
  const confirm = useCallback((options: Omit<Confirm, 'resolve'>) => new Promise<boolean>(resolve => { pendingConfirm.current?.resolve(false); pendingConfirm.current = { ...options, resolve }; setMenu(null); setConfirmation({ ...pendingConfirm.current, id: ++counter.current }); }), []);
  useEffect(() => () => pendingConfirm.current?.resolve(false), []);
  const closeConfirm = () => { if (pendingConfirm.current?.resolve !== confirmation?.resolve) return; confirmation?.resolve(confirmation.answer ?? false); pendingConfirm.current = null; setConfirmation(null); };
  const current = toasts.at(-1);
  return <UIContext.Provider value={{ toast, clearScope, confirm, menu: (title, items, head) => setMenu({ title, items, head }), hideMenu: () => setMenu(null), setBottomEdge, navHidden, setNavHidden }}>
    <OverlayContext.Provider value={registerOverlay}>{children}
    {toasts.length > 1 && !overlayDepth && <View pointerEvents="none" style={[styles.toast, { bottom: Math.max(bottomEdge, keyboard) + 14, height: 44, opacity: .55, transform: [{ scale: .94 }] }]} />}
    {current && <ToastView key={current.id} toast={current} covered={overlayDepth > 0} bottom={Math.max(bottomEdge, keyboard) + 8} dismiss={() => dismiss(current.id)} />}
    {menuState && <Sheet title={menuState.title} heading={menuState.head && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 }}><View style={{ width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.plate }}><Icon name={menuState.head.icon ?? 'doc'} /></View><View style={{ flex: 1, gap: 5 }}><Text size={16} weight="semibold">{menuState.title}</Text>{menuState.head.subtitle && <Text mono muted size={12}>{menuState.head.subtitle}</Text>}</View></View>} onClose={() => setMenu(null)}>{menuState.items.map((item, index) => <Pressable key={item.label} accessibilityRole="button" accessibilityLabel={`${item.label}${item.detail ? `, ${item.detail}` : ''}`} aria-disabled={item.disabled} accessibilityState={{ disabled: item.disabled }} disabled={item.disabled} onPress={() => { setMenu(null); item.action(); }} style={{ minHeight: 50, flexDirection: 'row', alignItems: 'center', gap: 14, opacity: item.disabled ? .42 : 1, borderTopWidth: item.destructive && !menuState.items[index - 1]?.destructive ? 1 : 0, borderTopColor: colors.line }}>
      {item.icon && <Icon name={item.icon} size={19} color={item.destructive ? colors.rose : colors.secondary} />}<Text size={16.5} color={item.destructive ? colors.rose : colors.text} style={{ flex: 1 }}>{item.label}</Text>{item.detail && <Text mono muted size={12.5}>{item.detail}</Text>}
    </Pressable>)}</Sheet>}
    {confirmation && <Sheet key={confirmation.id} title={confirmation.title} dismiss={confirmation.answer !== undefined} initialFocus={keepButton} onClose={closeConfirm}><Text size={14} color={colors.secondary} style={{ lineHeight: 21, marginBottom: 12 }}>{confirmation.body}</Text><View style={{ flexDirection: fontScale > 1.3 ? 'column-reverse' : 'row', gap: 10 }}><Button ref={keepButton} label={confirmation.keep ?? 'keep'} disabled={confirmation.answer !== undefined} onPress={() => setConfirmation({ ...confirmation, answer: false })} style={{ flexGrow: 1 }} /><Button label={confirmation.action ?? 'drop'} disabled={confirmation.answer !== undefined} tone={confirmation.signout ? 'signout' : 'rose'} onPress={() => setConfirmation({ ...confirmation, answer: true })} style={{ flexGrow: 1 }} /></View></Sheet>}
    </OverlayContext.Provider>
  </UIContext.Provider>;
}
function ToastView({ toast, bottom, dismiss, covered }: { toast: Toast; bottom: number; dismiss: () => void; covered: boolean }) {
  const reduced = useReducedMotion() !== false;
  const [hint, setHint] = useState('');
  useEffect(() => { if (!hint) return; const timer = setTimeout(() => setHint(''), 1400); return () => clearTimeout(timer); }, [hint]);
  const [arrival] = useState(() => new Animated.Value(0));
  const [swipe] = useState(() => new Animated.ValueXY());
  useEffect(() => { Animated.timing(arrival, { toValue: 1, duration: reduced ? 120 : 200, useNativeDriver: false }).start(); }, [arrival, reduced]);
  const [drain] = useState(() => new Animated.Value(1));
  const [paused, setPaused] = useState(false);
  const [screenReader, setScreenReader] = useState<boolean | null>(null);
  const remaining = useRef(toast.duration ?? (toast.tone === 'undo' ? 5000 : 3000));
  const settled = useRef(false);
  const announced = useRef(false);
  useEffect(() => { if (!covered && !announced.current) { announced.current = true; AccessibilityInfo.announceForAccessibility(toast.text); } }, [covered, toast.text]);
  const settle = useCallback(() => { if (!settled.current) { settled.current = true; toast.commit?.(); } dismiss(); }, [toast, dismiss]);
  useEffect(() => { let active = true; void AccessibilityInfo.isScreenReaderEnabled().then(value => { if (active) setScreenReader(value); }); const subscription = AccessibilityInfo.addEventListener('screenReaderChanged', setScreenReader); return () => { active = false; subscription.remove(); }; }, []);
  const leave = useCallback(() => Animated.timing(arrival, { toValue: 0, duration: reduced ? 100 : 160, useNativeDriver: false }).start(({ finished }) => { if (finished) settle(); }), [arrival, reduced, settle]);
  useEffect(() => {
    if (covered || paused || screenReader === null || toast.tone === 'error' || toast.tone === 'waiting' || screenReader && toast.tone === 'undo') return;
    const duration = remaining.current; const started = Date.now();
    Animated.timing(drain, { toValue: 0, duration, useNativeDriver: false }).start();
    const timer = setTimeout(leave, duration);
    return () => { clearTimeout(timer); drain.stopAnimation(); remaining.current = Math.max(0, remaining.current - (Date.now() - started)); };
  }, [covered, paused, toast.tone, drain, leave, screenReader]);
  // PanResponder stores callbacks until a gesture; it does not invoke them during render.
  // eslint-disable-next-line react-hooks/refs
  const pan = PanResponder.create({ onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 10 || g.dy > 10, onPanResponderMove: (_, g) => { setPaused(true); swipe.setValue({ x: g.dx, y: Math.max(0, g.dy) }); }, onPanResponderRelease: (_, g) => { if (Math.abs(g.dx) > 60 || g.dy > 40) leave(); else { setPaused(false); Animated.timing(swipe, { toValue: { x: 0, y: 0 }, duration: 160, useNativeDriver: false }).start(); } } });
  return <Animated.View pointerEvents={covered ? 'none' : 'auto'} accessibilityElementsHidden={covered} importantForAccessibility={covered ? 'no-hide-descendants' : 'auto'} style={{ display: covered ? 'none' : 'flex', position: 'absolute', alignSelf: 'center', width: '100%', maxWidth: 304, bottom, opacity: arrival, zIndex: 100, transform: [{ translateX: swipe.x }, { translateY: Animated.add(swipe.y, arrival.interpolate({ inputRange: [0, 1], outputRange: reduced ? [0, 0] : [8, 0] })) }] }}>{!!hint && <View pointerEvents="none" style={{ position: 'absolute', bottom: 52, right: 4, padding: 8, borderRadius: 10, backgroundColor: colors.raised }}><Text size={13}>{hint}</Text></View>}<Pressable {...pan.panHandlers} onPressIn={() => setPaused(true)} onPressOut={() => setPaused(false)} style={[styles.toast, { position: 'relative' }]} accessibilityLiveRegion="polite"><Icon name={toast.tone === 'error' ? 'offline' : toast.tone === 'waiting' ? 'question' : 'check'} size={18} color={toast.tone === 'error' ? colors.rose : toast.tone === 'waiting' ? colors.amber : colors.live} /><Text size={14} style={{ flex: 1 }}>{toast.text}</Text>
    {toast.undo && <ToastAction name="undo" label="undo" onLongPress={() => setHint('undo')} onPress={() => { settled.current = true; toast.undo?.(); dismiss(); }} />}{toast.retry && <ToastAction name="right" label="retry" onLongPress={() => setHint('retry')} onPress={() => { toast.retry?.(); dismiss(); }} />}<ToastAction name="close" label="dismiss" onLongPress={() => setHint('dismiss')} onPress={leave} />
    {toast.tone === 'undo' && <Animated.View style={{ position: 'absolute', bottom: 0, left: 18, height: 2, width: drain.interpolate({ inputRange: [0, 1], outputRange: ['0%', '85%'] }), backgroundColor: colors.live }} />}
  </Pressable></Animated.View>;
}
function ToastAction({ name, label, onPress, onLongPress }: { name: IconName; label: string; onPress: () => void; onLongPress: () => void }) { return <Pressable accessibilityRole="button" accessibilityLabel={label} hitSlop={6} onPress={onPress} onLongPress={onLongPress} style={{ width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' }}><Icon name={name} size={18} /></Pressable>; }
export function useUI() { const ui = useContext(UIContext); if (!ui) throw new Error('UIProvider missing'); return ui; }
export function useToastAnchor(edge: number | null) { const { setBottomEdge } = useUI(); useEffect(() => { if (edge !== null) setBottomEdge(edge); }, [edge, setBottomEdge]); }
const styles = StyleSheet.create({ toast: { position: 'absolute', alignSelf: 'center', width: '100%', maxWidth: 304, minHeight: 44, paddingLeft: 14, paddingRight: 4, flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.raised, borderWidth: 1, borderColor: colors.edge, borderRadius: 24, overflow: 'hidden', zIndex: 100 } });
