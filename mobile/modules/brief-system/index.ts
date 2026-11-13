import { requireOptionalNativeModule } from 'expo-modules-core';
export type UsbAwakeState = { enabled: boolean; usbConnected: boolean; active: boolean };
type BriefSystem = {
  getUsbAwakeState: () => Promise<UsbAwakeState>;
  setUsbAwakeEnabled: (enabled: boolean) => Promise<UsbAwakeState>;
  addListener: (event: 'onUsbAwakeChanged', listener: (state: UsbAwakeState) => void) => { remove: () => void };
  setLaunchInputActive: (active: boolean) => void;
  updateWidget: (snapshot: { unfiled: number; waiting: number; titles: string[]; questionId: string; signedIn?: boolean; syncedAt?: number | null; questionTitle?: string; questionProject?: string }) => Promise<void>;
  pinWidget: () => Promise<boolean>;
  addQuickTile: () => Promise<boolean>;
  readCrash: () => Promise<string | null>;
  getCrashContext: () => Promise<{ buildId: string; version: string; installedAt: number }>;
  clearCrash: () => Promise<void>;
};
export const briefSystem = requireOptionalNativeModule<BriefSystem>('BriefSystem');
