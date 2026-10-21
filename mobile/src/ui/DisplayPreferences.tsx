import { createContext, useContext, type ReactNode } from 'react';
const Context = createContext(1);
export function DisplayPreferences({ density, children }: { density: unknown; children: ReactNode }) {
  return <Context.Provider value={density === 'small' ? .92 : density === 'large' ? 1.12 : 1}>{children}</Context.Provider>;
}
export function useTextScale() { return useContext(Context); }
