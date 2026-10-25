import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { briefSystem } from '../../../modules/brief-system';
import { crashReceipt, parseCrash, parseCrashReceipts, pendingCrash, type CrashContext, type CrashReceipt, type LocalCrash } from './crashReport';

const sessionStartedAt = Date.now();
const receiptsKey = 'brief:crash:receipts';
let receiptWrite = Promise.resolve();

export async function crashContext(): Promise<CrashContext> {
  const native = await Promise.resolve(briefSystem?.getCrashContext?.()).catch(() => undefined);
  return { ...native, version: native?.version ?? Constants.expoConfig?.version ?? 'unknown', installedAt: native?.installedAt ?? 0, sessionStartedAt };
}

export async function readPendingCrash() {
  await receiptWrite.catch(() => {});
  const [js, native, receipts, context] = await Promise.all([
    AsyncStorage.getItem('brief:crash'), Promise.resolve(briefSystem?.readCrash()).catch(() => null), AsyncStorage.getItem(receiptsKey), crashContext(),
  ]);
  const records: LocalCrash[] = [];
  const jsReport = parseCrash(js); const nativeReport = parseCrash(native ?? null);
  if (jsReport) records.push({ source: 'js', report: jsReport });
  if (nativeReport) records.push({ source: 'native', report: nativeReport });
  return { crash: pendingCrash(records, parseCrashReceipts(receipts), context), context };
}

export function acknowledgeCrash(crash: LocalCrash, disposition: CrashReceipt['disposition']) {
  receiptWrite = receiptWrite.catch(() => {}).then(async () => {
    const receipts = parseCrashReceipts(await AsyncStorage.getItem(receiptsKey));
    receipts[crash.source] = crashReceipt(crash.report, disposition);
    await AsyncStorage.setItem(receiptsKey, JSON.stringify(receipts));
  });
  return receiptWrite;
}
