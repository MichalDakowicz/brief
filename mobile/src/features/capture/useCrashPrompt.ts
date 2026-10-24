import { useEffect, useState } from 'react';
import { useUI } from '../../ui/UIProvider';
import { useAppActive } from '../../ui/useAppActive';
import { acknowledgeCrash, readPendingCrash } from './crashStore';
import type { CrashContext, CrashReceipt, LocalCrash } from './crashReport';

export const crashRepository = { read: readPendingCrash, acknowledge: acknowledgeCrash };
export function useCrashPrompt(enabled: boolean, repository = crashRepository) {
  const [pending, setPending] = useState<{ crash?: LocalCrash; context: CrashContext }>();
  const [closed, setClosed] = useState(false);
  const { overlayVisible, toast } = useUI(); const active = useAppActive();
  useEffect(() => {
    if (!enabled || !active || overlayVisible || pending || closed) return;
    let mounted = true; let timer: ReturnType<typeof setTimeout> | undefined;
    void repository.read().then(value => {
      if (mounted && value.crash) timer = setTimeout(() => { if (mounted) setPending(value); }, 400);
    }).catch(() => {});
    return () => { mounted = false; clearTimeout(timer); };
  }, [enabled, active, overlayVisible, pending, closed, repository]);
  const acknowledge = async (disposition: CrashReceipt['disposition']) => {
    if (!pending?.crash) return;
    await repository.acknowledge(pending.crash, disposition);
    setClosed(true);
  };
  const dismiss = () => { setClosed(true); void acknowledge('dismissed').catch(() => toast({ text: 'could not save on this phone', tone: 'error', retry: dismiss })); };
  return { crash: closed ? undefined : pending?.crash, context: pending?.context, acknowledge, dismiss };
}
