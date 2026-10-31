import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { Dimensions, Keyboard, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { colors } from '../design/tokens';
import { Sheet } from './Sheet';
import { Text } from './Text';
import { ConfirmSheet } from './ConfirmSheet';
import { ConfirmationState, type ConfirmationOptions } from './confirmationState';
import { ToastView } from './ToastView';
import { ToastQueue, type Toast, type ToastAction } from './toastQueue';
import { DisplayPreferences, type DisplaySettings } from './DisplayPreferences';
import { Icon, type IconName } from './Icon';
import { OverlayContext } from './OverlayContext';

export type MenuItem = { label: string; icon?: IconName; action: () => void; detail?: string; destructive?: boolean; disabled?: boolean };
type MenuHead = { subtitle?: string; icon?: IconName };
type UI = { toast: (t: Toast) => void; clearScope: (scope: string) => void; confirm: (options: ConfirmationOptions) => Promise<boolean>; menu: (title: string, items: MenuItem[], head?: MenuHead) => void; hideMenu: () => void; setBottomEdge: (height: number) => void; navHidden: boolean; setNavHidden: (hidden: boolean) => void; setDisplayPreferences: (settings: DisplaySettings) => void; overlayVisible: boolean };
const UIContext = createContext<UI | null>(null);
export function UIProvider({ children }: { children: ReactNode }) {
  const [queue] = useState(() => new ToastQueue());
  const [toasts, setToasts] = useState(queue.items);
  useEffect(() => { let active = true; void AsyncStorage.getItem('brief:deferred-update-versions').then(saved => { const versions: unknown = saved ? JSON.parse(saved) : []; if (active && Array.isArray(versions)) { queue.restoreDeferredVersions(versions.filter((value): value is string => typeof value === 'string')); setToasts(queue.items); } }).catch(() => {}); return () => { active = false; }; }, [queue]);
  const [confirmations] = useState(() => new ConfirmationState());
  const [confirmation, setConfirmation] = useState(confirmations.current);
  const [menuState, setMenu] = useState<{ title: string; items: MenuItem[]; head?: MenuHead } | null>(null);

  const insets = useSafeAreaInsets();
  const [display, setDisplayPreferences] = useState<DisplaySettings>({});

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
  const confirm = useCallback((options: ConfirmationOptions) => {
    Keyboard.dismiss(); setMenu(null);
    const pending = confirmations.request(options); setConfirmation(confirmations.current); return pending;
  }, [confirmations]);
  useEffect(() => () => confirmations.cancel(), [confirmations]);
  const answerConfirm = (id: number, answer: boolean) => { confirmations.answer(id, answer); setConfirmation(confirmations.current); };
  const closeConfirm = (id: number) => { confirmations.finish(id); setConfirmation(confirmations.current); };
  return <DisplayPreferences density={display.density} textSize={display.textSize}><UIContext.Provider value={{ toast, clearScope, confirm, menu: (title, items, head) => setMenu({ title, items, head }), hideMenu: () => setMenu(null), setBottomEdge, navHidden, setNavHidden, setDisplayPreferences, overlayVisible: overlayDepth > 0 }}>
    <OverlayContext.Provider value={registerOverlay}>{children}
    {toasts.length > 1 && !overlayDepth && <View pointerEvents="none" style={{ position: 'absolute', alignSelf: 'center', width: '100%', maxWidth: 290, bottom: Math.max(bottomEdge, keyboard) + 16, height: 44, borderWidth: 1, borderColor: colors.pressed, borderRadius: 24, backgroundColor: '#2A2D32' }} />}
    {toasts.map((item, index) => <ToastView key={item.id} toast={item} covered={overlayDepth > 0 || index !== toasts.length - 1} bottom={Math.max(bottomEdge, keyboard) + 8} onAction={finishToast} />)}
    {menuState && <Sheet title={menuState.title} heading={menuState.head && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 }}><View style={{ width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.plate }}><Icon name={menuState.head.icon ?? 'doc'} /></View><View style={{ flex: 1, gap: 5 }}><Text size={16} weight="semibold">{menuState.title}</Text>{menuState.head.subtitle && <Text mono muted size={12}>{menuState.head.subtitle}</Text>}</View></View>} onClose={() => setMenu(null)}>{menuState.items.map((item, index) => <Pressable key={item.label} accessibilityRole="button" accessibilityLabel={`${item.label}${item.detail ? `, ${item.detail}` : ''}`} aria-disabled={item.disabled} accessibilityState={{ disabled: item.disabled }} disabled={item.disabled} onPress={() => { setMenu(null); item.action(); }} style={{ minHeight: 50, flexDirection: 'row', alignItems: 'center', gap: 14, opacity: item.disabled ? .42 : 1, borderTopWidth: item.destructive && !menuState.items[index - 1]?.destructive ? 1 : 0, borderTopColor: colors.line }}>
      {item.icon && <Icon name={item.icon} size={19} color={item.destructive ? colors.rose : colors.secondary} />}<Text size={16.5} color={item.destructive ? colors.rose : colors.text} style={{ flex: 1 }}>{item.label}</Text>{item.detail && <Text mono muted size={12.5}>{item.detail}</Text>}
    </Pressable>)}</Sheet>}
    {confirmation && <ConfirmSheet key={confirmation.id} entry={confirmation} answer={answerConfirm} close={closeConfirm} />}
    </OverlayContext.Provider>
  </UIContext.Provider></DisplayPreferences>;
}
export function useUI() { const ui = useContext(UIContext); if (!ui) throw new Error('UIProvider missing'); return ui; }
export function useToastAnchor(edge: number | null) { const { setBottomEdge } = useUI(); useEffect(() => { if (edge !== null) setBottomEdge(edge); }, [edge, setBottomEdge]); }
