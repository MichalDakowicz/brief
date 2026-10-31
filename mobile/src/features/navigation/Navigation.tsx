import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { BackHandler, Platform } from 'react-native';
import type { Route } from '../../lib/model';
import { navigationRoot, navigationState, type NavigationAction, type NavigationState, type RootScreen } from './navigationState';

const Context = createContext<{ route: Route; activeRoot: RootScreen; go: (r: Route) => void; back: () => void; root: (r: Route) => void; selectTab: (screen: RootScreen) => void; scrollRequest: number; scrollOffset: number; saveScroll: (y: number) => void } | null>(null);
export function Navigation({ children }: { children: ReactNode }) {
  const [state, setState] = useState<NavigationState>({ stack: [{ screen: 'dump' }], scrollRequest: 0 });
  const { stack, scrollRequest } = state;
  const [session] = useState(() => Math.random().toString(36).slice(2));
  const history = useRef({ state, entries: new Map<number, Route[]>(), session, key: 0, serial: 0, pendingBack: false });
  const [positions] = useState(() => new WeakMap<Route, number>());
  const route = stack.at(-1)!;
  const scrollOffset = positions.get(route) ?? 0;
  const saveScroll = useCallback((y: number) => { positions.set(route, Math.max(0, y)); }, [positions, route]);
  const dispatch = useCallback((action: NavigationAction) => {
    const next = navigationState(history.current.state, action);
    history.current.state = next; setState(next);
    return next;
  }, [history]);
  const writeHistory = useCallback((next: NavigationState, push: boolean) => {
    if (Platform.OS !== 'web') return;
    const current = history.current;
    if (push) current.key = ++current.serial;
    current.entries.set(current.key, next.stack);
    window.history[push ? 'pushState' : 'replaceState']({ ...window.history.state, briefNavigation: { session: current.session, key: current.key } }, '', `${window.location.pathname}${window.location.search}#${next.stack.at(-1)!.screen}`);
  }, [history]);
  const back = useCallback(() => {
    if (history.current.pendingBack) return;
    if (Platform.OS === 'web' && history.current.state.stack.length > 1) { history.current.pendingBack = true; window.history.back(); }
    else dispatch({ type: 'back' });
  }, [dispatch, history]);
  const go = useCallback((r: Route) => { if (!history.current.pendingBack) writeHistory(dispatch({ type: 'go', route: r }), true); }, [dispatch, history, writeHistory]);
  const root = useCallback((r: Route) => { if (!history.current.pendingBack) writeHistory(dispatch({ type: 'root', route: r }), false); }, [dispatch, history, writeHistory]);
  const selectTab = useCallback((screen: RootScreen) => { if (!history.current.pendingBack) writeHistory(dispatch({ type: 'tab', screen }), false); }, [dispatch, history, writeHistory]);
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => { if (stack.length <= 1) return false; back(); return true; });
    return () => subscription.remove();
  }, [stack.length, back]);
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    writeHistory(history.current.state, false);
    const handler = (event: PopStateEvent) => {
      const current = history.current;
      current.pendingBack = false;
      const entry = event.state?.briefNavigation;
      const saved = entry?.session === current.session ? current.entries.get(entry.key) : undefined;
      if (saved) { current.key = entry.key; dispatch({ type: 'restore', stack: saved }); }
    };
    window.addEventListener('popstate', handler); return () => window.removeEventListener('popstate', handler);
  }, [dispatch, history, writeHistory]);
  const activeRoot = navigationRoot(stack);
  const value = useMemo(() => ({ route, activeRoot, go, back, root, selectTab, scrollRequest, scrollOffset, saveScroll }), [route, activeRoot, go, back, root, selectTab, scrollRequest, scrollOffset, saveScroll]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useNavigation() { const nav = useContext(Context); if (!nav) throw new Error('Navigation missing'); return nav; }
