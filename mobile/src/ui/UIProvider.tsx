import { createContext, useCallback, useContext, useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Dimensions, Keyboard, Pressable, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { colors } from '../design/tokens';
import { Sheet } from './Sheet';
import { Text } from './Text';
import { Button } from './Button';
import { ToastView } from './ToastView';
import { ToastQueue, type Toast, type ToastAction } from './toastQueue';
import { DisplayPreferences, displayTextScale, type DisplaySettings } from './DisplayPreferences';
import { Icon, type IconName } from './Icon';
import { OverlayContext } from './OverlayContext';

type Confirm = { title: string; body: string; keep?: string; action?: string; signout?: boolean; resolve: (answer: boolean) => void };
export type MenuItem = { label: string; icon?: IconName; action: () => void; detail?: string; destructive?: boolean; disabled?: boolean };
type MenuHead = { subtitle?: string; icon?: IconName };
type UI = { toast: (t: Toast) => void; clearScope: (scope: string) => void; confirm: (options: Omit<Confirm, 'resolve'>) => Promise<boolean>; menu: (title: string, items: MenuItem[], head?: MenuHead) => void; hideMenu: () => void; setBottomEdge: (height: number) => void; navHidden: boolean; setNavHidden: (hidden: boolean) => void; setDisplayPreferences: (settings: DisplaySettings) => void; overlayVisible: boolean };
const UIContext = createContext<UI | null>(null);
export function UIProvider({ children }: { children: ReactNode }) {
  const [queue] = useState(() => new ToastQueue());
  const [toasts, setToasts] = useState(queue.items);
  useEffect(() => { let active = true; void AsyncStorage.getItem('brief:deferred-update-versions').then(saved => { const versions: unknown = saved ? JSON.parse(saved) : []; if (active && Array.isArray(versions)) { queue.restoreDeferredVersions(versions.filter((value): value is string => typeof value === 'string')); setToasts(queue.items); } }).catch(() => {}); return () => { active = false; }; }, [queue]);
  const [confirmation, setConfirmation] = useState<(Confirm & { id: number; answer?: boolean }) | null>(null);
  const pendingConfirm = useRef<Confirm | null>(null);
  const keepButton = useRef<ComponentRef<typeof View>>(null);
  const [menuState, setMenu] = useState<{ title: string; items: MenuItem[]; head?: MenuHead } | null>(null);
  const counter = useRef(0);
  const insets = useSafeAreaInsets();
  const [display, setDisplayPreferences] = useState<DisplaySettings>({});
  const { fontScale } = useWindowDimensions(); const textScale = displayTextScale(display);
  const [bottomEdge, setBottomEdge] = useState(insets.bottom + 66);
  const [keyboard, setKeyboard] = useState(0);
  const [navHidden, setNavHidden] = useState(false);
  const [overlayDepth, setOverlayDepth] = useState(0);
  const registerOverlay = useCallback(() => { setOverlayDepth(depth => depth + 1); return () => setOverlayDepth(depth => Math.max(0, depth - 1)); }, []);
  useEffect(() => { const show = Keyboard.addListener('keyboardDidShow', event => setKeyboard(Math.max(0, Dimensions.get('window').height - event.endCoordinates.screenY))); const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboard(0)); return () => { show.remove(); hide.remove(); }; }, []);
  const toast = useCallback((value: Toast) => { queue.add(value); setToasts(queue.items); }, [queue]);
  const finishToast = useCallback((id: number, action: ToastAction) => {
    const undo = action === 'undo' && queue.items.some(item => item.id === id && item.undo);
    queue.finish(id, action); setToasts(queue.items);
    if (action === 'later') void AsyncStorage.setItem('brief:deferred-update-versions', JSON.stringify(queue.deferred)).catch(() => {});
    if (undo && display.haptics !== false) void Haptics.selectionAsync().catch(() => {});
  }, [queue, display.haptics]);
  const clearScope = useCallback((scope: string) => { queue.clearScope(scope); setToasts(queue.items); }, [queue]);
  const confirm = useCallback((options: Omit<Confirm, 'resolve'>) => new Promise<boolean>(resolve => { Keyboard.dismiss(); pendingConfirm.current?.resolve(false); pendingConfirm.current = { ...options, resolve }; setMenu(null); setConfirmation({ ...pendingConfirm.current, id: ++counter.current }); }), []);
  useEffect(() => () => pendingConfirm.current?.resolve(false), []);
  const closeConfirm = () => { if (pendingConfirm.current?.resolve !== confirmation?.resolve) return; confirmation?.resolve(confirmation.answer ?? false); pendingConfirm.current = null; setConfirmation(null); };
  return <DisplayPreferences density={display.density} textSize={display.textSize}><UIContext.Provider value={{ toast, clearScope, confirm, menu: (title, items, head) => setMenu({ title, items, head }), hideMenu: () => setMenu(null), setBottomEdge, navHidden, setNavHidden, setDisplayPreferences, overlayVisible: overlayDepth > 0 }}>
    <OverlayContext.Provider value={registerOverlay}>{children}
    {toasts.length > 1 && !overlayDepth && <View pointerEvents="none" style={{ position: 'absolute', alignSelf: 'center', width: '100%', maxWidth: 290, bottom: Math.max(bottomEdge, keyboard) + 16, height: 44, borderWidth: 1, borderColor: colors.pressed, borderRadius: 24, backgroundColor: '#2A2D32' }} />}
    {toasts.map((item, index) => <ToastView key={item.id} toast={item} covered={overlayDepth > 0 || index !== toasts.length - 1} bottom={Math.max(bottomEdge, keyboard) + 8} onAction={finishToast} />)}
    {menuState && <Sheet title={menuState.title} heading={menuState.head && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 }}><View style={{ width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.plate }}><Icon name={menuState.head.icon ?? 'doc'} /></View><View style={{ flex: 1, gap: 5 }}><Text size={16} weight="semibold">{menuState.title}</Text>{menuState.head.subtitle && <Text mono muted size={12}>{menuState.head.subtitle}</Text>}</View></View>} onClose={() => setMenu(null)}>{menuState.items.map((item, index) => <Pressable key={item.label} accessibilityRole="button" accessibilityLabel={`${item.label}${item.detail ? `, ${item.detail}` : ''}`} aria-disabled={item.disabled} accessibilityState={{ disabled: item.disabled }} disabled={item.disabled} onPress={() => { setMenu(null); item.action(); }} style={{ minHeight: 50, flexDirection: 'row', alignItems: 'center', gap: 14, opacity: item.disabled ? .42 : 1, borderTopWidth: item.destructive && !menuState.items[index - 1]?.destructive ? 1 : 0, borderTopColor: colors.line }}>
      {item.icon && <Icon name={item.icon} size={19} color={item.destructive ? colors.rose : colors.secondary} />}<Text size={16.5} color={item.destructive ? colors.rose : colors.text} style={{ flex: 1 }}>{item.label}</Text>{item.detail && <Text mono muted size={12.5}>{item.detail}</Text>}
    </Pressable>)}</Sheet>}
    {confirmation && <Sheet key={confirmation.id} title={confirmation.title} dismiss={confirmation.answer !== undefined} initialFocus={keepButton} onClose={closeConfirm}><Text size={14} color={colors.secondary} style={{ lineHeight: 21, marginBottom: 12 }}>{confirmation.body}</Text><View style={{ flexDirection: fontScale * textScale > 1.3 ? 'column-reverse' : 'row', gap: 10 }}><Button ref={keepButton} label={confirmation.keep ?? 'keep'} disabled={confirmation.answer !== undefined} onPress={() => setConfirmation({ ...confirmation, answer: false })} style={{ flexGrow: 1 }} /><Button label={confirmation.action ?? 'drop'} disabled={confirmation.answer !== undefined} tone={confirmation.signout ? 'signout' : 'danger'} onPress={() => setConfirmation({ ...confirmation, answer: true })} style={{ flexGrow: 1 }} /></View></Sheet>}
    </OverlayContext.Provider>
  </UIContext.Provider></DisplayPreferences>;
}
export function useUI() { const ui = useContext(UIContext); if (!ui) throw new Error('UIProvider missing'); return ui; }
export function useToastAnchor(edge: number | null) { const { setBottomEdge } = useUI(); useEffect(() => { if (edge !== null) setBottomEdge(edge); }, [edge, setBottomEdge]); }
