import { useCallback, useEffect, useRef, useState } from 'react';

type Label = { text: string; center: number; detail?: string };
export function useNavLabel() {
  const [label, setLabel] = useState<Label>();
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const dismiss = useCallback(() => { clearTimeout(timer.current); setLabel(undefined); }, []);
  const show = useCallback((next: Label) => {
    clearTimeout(timer.current);
    setLabel(next);
    timer.current = setTimeout(() => setLabel(undefined), 1400);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);
  return { label, show, dismiss };
}
