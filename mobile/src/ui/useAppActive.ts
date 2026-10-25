import { useEffect, useState } from 'react';
import { AppState, Platform } from 'react-native';

function isActive() {
  return Platform.OS === 'web' ? document.visibilityState !== 'hidden' : AppState.currentState === 'active';
}

export function useAppActive() {
  const [active, setActive] = useState(isActive);
  useEffect(() => {
    const update = () => setActive(isActive());
    update();
    if (Platform.OS === 'web') {
      document.addEventListener('visibilitychange', update);
      return () => document.removeEventListener('visibilitychange', update);
    }
    const subscription = AppState.addEventListener('change', update);
    return () => subscription.remove();
  }, []);
  return active;
}
