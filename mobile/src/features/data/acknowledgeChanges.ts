/** Persist acknowledged rows before dropping their replayable outbox batch. */
export async function acknowledgeChanges<T>(next: T, persist: (value: T) => Promise<void>, publish: (value: T) => void, removeBatch: () => Promise<void>) {
  await persist(next);
  publish(next);
  await removeBatch();
}
