import { useEffect, useState } from 'react';

export function useBriefArrival(enabled: boolean, createdAt: string) {
  const [fresh, setFresh] = useState(() => enabled && Date.now() - Date.parse(createdAt) < 1500);
  useEffect(() => {
    if (!fresh) return;
    const timer = setTimeout(() => setFresh(false), 1200);
    return () => clearTimeout(timer);
  }, [fresh]);
  return fresh;
}
