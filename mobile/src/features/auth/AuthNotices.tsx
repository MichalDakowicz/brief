import { useEffect } from 'react';
import { useUI } from '../../ui/UIProvider';
export function AuthNotices({ error, clear }: { error: string | null; clear: () => void }) {
  const { toast } = useUI();
  useEffect(() => { if (error) { toast({ text: error, tone: 'error' }); clear(); } }, [error, clear, toast]);
  return null;
}
