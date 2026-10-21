import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../design/tokens';
import { Sheet } from './Sheet';
import { Text } from './Text';
import { Button } from './Button';
import { IconButton } from './IconButton';
import { Icon, type IconName } from './Icon';

type Toast = { text: string; scope?: string; tone?: 'done' | 'undo' | 'error' | 'waiting'; undo?: () => void; commit?: () => void; retry?: () => void };
type Confirm = { title: string; body: string; keep?: string; action?: string; signout?: boolean; resolve: (answer: boolean) => void };
export type MenuItem = { label: string; icon?: IconName; action: () => void; detail?: string; destructive?: boolean; disabled?: boolean };
type UI = { toast: (t: Toast) => void; clearScope: (scope: string) => void; confirm: (options: Omit<Confirm, 'resolve'>) => Promise<boolean>; menu: (title: string, items: MenuItem[]) => void; hideMenu: () => void };
const UIContext = createContext<UI | null>(null);
export function UIProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<(Toast & { id: number })[]>([]);
  const [confirmation, setConfirmation] = useState<Confirm | null>(null);
  const [menuState, setMenu] = useState<{ title: string; items: MenuItem[] } | null>(null);
  const counter = useRef(0);
  const toastQueue = useRef<(Toast & { id: number })[]>([]);
  const insets = useSafeAreaInsets();
  const toast = useCallback((value: Toast) => {
    const old = toastQueue.current;
    const next = [...old.filter(t => !(t.tone === 'undo' && value.tone === 'undo')), { ...value, id: ++counter.current }].slice(-2);
    // Eviction settles pending work outside React's state updater.
    old.filter(t => !next.some(n => n.id === t.id)).forEach(t => t.commit?.());
    toastQueue.current = next; setToasts(next);
    AccessibilityInfo.announceForAccessibility(value.text);
  }, []);
  const dismiss = useCallback((id: number) => { toastQueue.current = toastQueue.current.filter(t => t.id !== id); setToasts(toastQueue.current); }, []);
  const clearScope = useCallback((scope: string) => { toastQueue.current = toastQueue.current.filter(t => t.scope !== scope); setToasts(toastQueue.current); }, []);
  const confirm = useCallback((options: Omit<Confirm, 'resolve'>) => new Promise<boolean>(resolve => { setMenu(null); setConfirmation({ ...options, resolve }); }), []);
  const closeConfirm = (answer: boolean) => { confirmation?.resolve(answer); setConfirmation(null); };
  const current = toasts.at(-1);
  return <UIContext.Provider value={{ toast, clearScope, confirm, menu: (title, items) => setMenu({ title, items }), hideMenu: () => setMenu(null) }}>
    {children}
    {current && <ToastView key={current.id} toast={current} bottom={insets.bottom + 82} dismiss={() => dismiss(current.id)} />}
    {menuState && <Sheet title={menuState.title} onClose={() => setMenu(null)}>{menuState.items.map(item => <Pressable key={item.label} accessibilityRole="button" accessibilityState={{ disabled: item.disabled }} disabled={item.disabled} onPress={() => { setMenu(null); item.action(); }} style={{ minHeight: 50, flexDirection: 'row', alignItems: 'center', gap: 14, opacity: item.disabled ? .42 : 1 }}>
      {item.icon && <Icon name={item.icon} color={item.destructive ? colors.rose : colors.secondary} />}<Text size={16.5} color={item.destructive ? colors.rose : colors.text} style={{ flex: 1 }}>{item.label}</Text>{item.detail && <Text mono muted size={12}>{item.detail}</Text>}
    </Pressable>)}</Sheet>}
    {confirmation && <Sheet title={confirmation.title} onClose={() => closeConfirm(false)}><Text color={colors.secondary} style={{ lineHeight: 21, marginBottom: 12 }}>{confirmation.body}</Text><View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}><Button label={confirmation.keep ?? 'keep'} onPress={() => closeConfirm(false)} style={{ flexGrow: 1 }} /><Button label={confirmation.action ?? 'drop'} tone={confirmation.signout ? 'signout' : 'rose'} onPress={() => closeConfirm(true)} style={{ flexGrow: 1 }} /></View></Sheet>}
  </UIContext.Provider>;
}
function ToastView({ toast, bottom, dismiss }: { toast: Toast; bottom: number; dismiss: () => void }) {
  const [drain] = useState(() => new Animated.Value(1));
  const [paused, setPaused] = useState(false);
  const [screenReader, setScreenReader] = useState(false);
  const remaining = useRef(toast.tone === 'undo' ? 5000 : 3000);
  const settled = useRef(false);
  const settle = useCallback(() => { if (!settled.current) { settled.current = true; toast.commit?.(); } dismiss(); }, [toast, dismiss]);
  useEffect(() => { void AccessibilityInfo.isScreenReaderEnabled().then(setScreenReader); }, []);
  useEffect(() => {
    if (paused || toast.tone === 'error' || toast.tone === 'waiting' || screenReader && toast.tone === 'undo') return;
    const duration = remaining.current; const started = Date.now();
    Animated.timing(drain, { toValue: 0, duration, useNativeDriver: false }).start();
    const timer = setTimeout(settle, duration);
    return () => { clearTimeout(timer); drain.stopAnimation(); remaining.current = Math.max(0, remaining.current - (Date.now() - started)); };
  }, [paused, toast.tone, drain, settle, screenReader]);
  return <Pressable onPressIn={() => setPaused(true)} onPressOut={() => setPaused(false)} style={[styles.toast, { bottom }]} accessibilityLiveRegion="polite"><Icon name={toast.tone === 'error' ? 'offline' : toast.tone === 'waiting' ? 'question' : 'check'} size={18} color={toast.tone === 'error' ? colors.rose : toast.tone === 'waiting' ? colors.amber : colors.live} /><Text size={14} style={{ flex: 1 }}>{toast.text}</Text>
    {toast.undo && <IconButton name="undo" label="undo" onPress={() => { settled.current = true; toast.undo?.(); dismiss(); }} />}{toast.retry && <IconButton name="right" label="retry" onPress={() => { toast.retry?.(); dismiss(); }} />}<IconButton name="close" label="dismiss" onPress={settle} />
    {toast.tone === 'undo' && <Animated.View style={{ position: 'absolute', bottom: 0, left: 18, height: 2, width: drain.interpolate({ inputRange: [0, 1], outputRange: ['0%', '85%'] }), backgroundColor: colors.live }} />}
  </Pressable>;
}
export function useUI() { const ui = useContext(UIContext); if (!ui) throw new Error('UIProvider missing'); return ui; }
const styles = StyleSheet.create({ toast: { position: 'absolute', left: 20, right: 20, minHeight: 44, paddingLeft: 14, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.raised, borderWidth: 1, borderColor: colors.edge, borderRadius: 24, overflow: 'hidden', zIndex: 100 } });
