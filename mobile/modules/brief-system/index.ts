import { requireOptionalNativeModule } from 'expo-modules-core';
type BriefSystem = {
  setLaunchInputActive: (active: boolean) => void;
  updateWidget: (snapshot: { unfiled: number; waiting: number; titles: string[]; questionId: string; signedIn?: boolean; syncedAt?: number | null; questionTitle?: string; questionProject?: string }) => Promise<void>;
  pinWidget: () => Promise<boolean>;
  addQuickTile: () => Promise<boolean>;
  readCrash: () => Promise<string | null>;
  getCrashContext: () => Promise<{ buildId: string; version: string; installedAt: number }>;
  clearCrash: () => Promise<void>;
};
export const briefSystem = requireOptionalNativeModule<BriefSystem>('BriefSystem');
