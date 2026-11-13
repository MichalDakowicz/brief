import { useEffect, useState } from 'react';
import { briefSystem, type UsbAwakeState } from '../../../modules/brief-system';
import { useUI } from '../../ui/UIProvider';

export function useUsbAwake() {
  const [state, setState] = useState<UsbAwakeState>({ enabled: false, usbConnected: false, active: false });
  const { toast } = useUI();
  useEffect(() => {
    if (!briefSystem) return;
    let alive = true;
    const subscription = briefSystem.addListener('onUsbAwakeChanged', next => { if (alive) setState(next); });
    void briefSystem.getUsbAwakeState().then(next => { if (alive && next) setState(next); }).catch(() => {});
    return () => { alive = false; subscription.remove(); };
  }, []);
  const enable = (enabled: boolean) => {
    void briefSystem?.setUsbAwakeEnabled(enabled).then(setState).catch(error => toast({ text: String(error), tone: 'error' }));
  };
  return { ...state, supported: !!briefSystem, enable };
}
