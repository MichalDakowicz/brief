export type CrashRecord = { signature: string; stack: string; count: number; filedCount?: number; at: number; buildId?: string; version?: string; development?: boolean };
export type LocalCrash = { source: 'js' | 'native'; report: CrashRecord };
export type CrashReceipt = { signature: string; count: number; at: number; disposition: 'dismissed' | 'filed' };
export type CrashReceipts = Partial<Record<LocalCrash['source'], CrashReceipt>>;
export type CrashContext = { buildId?: string; version: string; installedAt: number; sessionStartedAt: number };

export function parseCrash(raw: string | null): CrashRecord | undefined {
  try {
    const value = JSON.parse(raw ?? 'null');
    if (!value || !/^[a-f0-9]{64}$/i.test(value.signature) || typeof value.stack !== 'string' || !value.stack.trim() || !Number.isSafeInteger(value.count) || value.count < 1 || !Number.isFinite(value.at) || value.at <= 0) return;
    return { signature: value.signature, stack: value.stack.slice(0, 30000), count: value.count, at: value.at,
      filedCount: Number.isSafeInteger(value.filedCount) && value.filedCount >= 0 ? value.filedCount : 0,
      buildId: typeof value.buildId === 'string' ? value.buildId : undefined,
      version: typeof value.version === 'string' ? value.version : undefined,
      development: typeof value.development === 'boolean' ? value.development : undefined };
  } catch { return; }
}

export function parseCrashReceipts(raw: string | null): CrashReceipts {
  try {
    const value = JSON.parse(raw ?? '{}'); const receipts: CrashReceipts = {};
    for (const source of ['js', 'native'] as const) {
      const receipt = value?.[source];
      if (receipt && typeof receipt.signature === 'string' && Number.isSafeInteger(receipt.count) && Number.isFinite(receipt.at) && ['dismissed', 'filed'].includes(receipt.disposition)) receipts[source] = receipt;
    }
    return receipts;
  } catch { return {}; }
}

export function pendingCrash(records: LocalCrash[], receipts: CrashReceipts, context: CrashContext): LocalCrash | undefined {
  return records.filter(({ source, report }) => {
    const receipt = receipts[source];
    return report.at >= context.installedAt && report.at < context.sessionStartedAt
      && (!report.buildId || !context.buildId || report.buildId === context.buildId)
      && (report.filedCount ?? 0) < report.count
      && !(receipt?.signature === report.signature && receipt.count >= report.count && receipt.at >= report.at);
  }).sort((a, b) => b.report.at - a.report.at)[0];
}

export function crashReceipt(report: CrashRecord, disposition: CrashReceipt['disposition']): CrashReceipt {
  return { signature: report.signature, count: report.count, at: report.at, disposition };
}
