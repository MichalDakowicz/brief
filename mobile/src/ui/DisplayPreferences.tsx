import { createContext, useContext, type ReactNode } from 'react';
const Context = createContext(1);
export type DisplaySettings = { density?: unknown; textSize?: unknown; haptics?: unknown };
export function displayTextScale({ density, textSize }: DisplaySettings) { return (textSize ?? density) === 'small' ? .92 : (textSize ?? density) === 'large' ? 1.12 : 1; }
export function DisplayPreferences({ density, textSize, children }: { density: unknown; textSize?: unknown; children: ReactNode }) {
  return <Context.Provider value={displayTextScale({ density, textSize })}>{children}</Context.Provider>;
}
export function useTextScale() { return useContext(Context); }
