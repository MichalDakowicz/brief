import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { BackHandler, Platform } from 'react-native';
import type { Route } from '../../lib/model';

const Context = createContext<{ route: Route; go: (r: Route) => void; back: () => void; root: (r: Route) => void } | null>(null);
export function Navigation({ children }: { children: ReactNode }) {
  const [stack, setStack] = useState<Route[]>([{ screen: 'dump' }]);
  const back = useCallback(() => setStack(old => old.length > 1 ? old.slice(0, -1) : old), []);
  const go = useCallback((r: Route) => { setStack(old => [...old, r]); if (Platform.OS === 'web') window.history.pushState({}, '', `/#${r.screen}`); }, []);
  const root = useCallback((r: Route) => setStack([r]), []);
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
  const value = useMemo(() => ({ route: stack.at(-1)!, go, back, root }), [stack, go, back, root]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useNavigation() { const nav = useContext(Context); if (!nav) throw new Error('Navigation missing'); return nav; }
