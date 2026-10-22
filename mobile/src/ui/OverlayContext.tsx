import { createContext, useContext, useEffect } from 'react';

export const OverlayContext = createContext<(() => () => void) | null>(null);

export function useOverlay() {
  const register = useContext(OverlayContext);
  useEffect(() => register?.(), [register]);
}
