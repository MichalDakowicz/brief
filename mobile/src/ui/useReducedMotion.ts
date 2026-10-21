import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

export function useReducedMotion() {
  const [reduced, setReduced] = useState<boolean | null>(null);
  useEffect(() => {
    let active = true;
    void AccessibilityInfo.isReduceMotionEnabled().then(value => { if (active) setReduced(value); });
    const change = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => { active = false; change.remove(); };
  }, []);
  return reduced;
}
