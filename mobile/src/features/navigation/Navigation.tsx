import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, type ReactNode } from 'react';
import { BackHandler, Platform } from 'react-native';
import type { Route } from '../../lib/model';
import { navigationState, type RootScreen } from './navigationState';

const Context = createContext<{ route: Route; go: (r: Route) => void; back: () => void; root: (r: Route) => void; selectTab: (screen: RootScreen) => void; scrollRequest: number } | null>(null);
export function Navigation({ children }: { children: ReactNode }) {
  const [{ stack, scrollRequest }, dispatch] = useReducer(navigationState, { stack: [{ screen: 'dump' }], scrollRequest: 0 });
  const back = useCallback(() => dispatch({ type: 'back' }), []);
  const go = useCallback((r: Route) => { dispatch({ type: 'go', route: r }); if (Platform.OS === 'web') window.history.pushState({}, '', `/#${r.screen}`); }, []);
  const root = useCallback((r: Route) => dispatch({ type: 'root', route: r }), []);
  const selectTab = useCallback((screen: RootScreen) => dispatch({ type: 'tab', screen }), []);
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => { if (stack.length <= 1) return false; back(); return true; });
    return () => subscription.remove();
  }, [stack.length, back]);
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const handler = () => back();
    window.addEventListener('popstate', handler); return () => window.removeEventListener('popstate', handler);
  }, [back]);
  const value = useMemo(() => ({ route: stack.at(-1)!, go, back, root, selectTab, scrollRequest }), [stack, go, back, root, selectTab, scrollRequest]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useNavigation() { const nav = useContext(Context); if (!nav) throw new Error('Navigation missing'); return nav; }
