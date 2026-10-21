type Result = { error: { message: string } | null };

/** Auth and Data API clocks can briefly disagree just after token issuance. */
export async function tokenClockRetry<T extends Result>(operation: () => PromiseLike<T>, wait = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms))): Promise<T> {
  let result = await operation();
  for (const delay of [500, 1000, 2000, 4000]) {
    if (result.error?.message !== 'JWT issued at future') break;
    await wait(delay);
    result = await operation();
  }
  return result;
}
