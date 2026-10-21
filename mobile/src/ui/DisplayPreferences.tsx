import { createContext, useContext, type ReactNode } from 'react';
const Context = createContext(1);
export function DisplayPreferences({ density, textSize, children }: { density: unknown; textSize?: unknown; children: ReactNode }) {
  return <Context.Provider value={(textSize ?? density) === 'small' ? .92 : (textSize ?? density) === 'large' ? 1.12 : 1}>{children}</Context.Provider>;
}
export function useTextScale() { return useContext(Context); }
