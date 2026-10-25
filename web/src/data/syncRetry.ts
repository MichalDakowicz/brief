export function createSyncRetry() {
  let failures = 0;
  let retryAt = 0;
  return {
    ready: (now: number) => now >= retryAt,
    fail(now: number) {
      retryAt = now + Math.min(60_000, 2_000 * 2 ** Math.min(failures++, 5));
    },
    reset() {
      failures = 0;
      retryAt = 0;
    },
  };
}
