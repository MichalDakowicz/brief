type Storage = { getItem: (key: string) => Promise<string | null>; setItem: (key: string, value: string) => Promise<void> };
type DraftWrite = { value?: string; transform?: (saved: string | null) => string; failed?: boolean };

/** Serialize by key so slow photo writes cannot land after a newer draft. */
export class DraftStorage {
  private writes = new Map<string, Promise<void>>();
  private latest = new Map<string, DraftWrite>();
  private storage: Storage;
  constructor(storage: Storage) { this.storage = storage; }

  async read(key: string) {
    await this.writes.get(key)?.catch(() => {});
    return this.storage.getItem(key);
  }

  write(key: string, value: string) {
    return this.enqueue(key, { value });
  }

  /** Complete a submission against the latest draft, even after a sheet remount. */
  update(key: string, transform: (saved: string | null) => string, retry = false) {
    const pending = this.latest.get(key);
    if (retry && pending?.transform !== transform) return Promise.resolve();
    return this.enqueue(key, retry ? pending! : { transform });
  }

  private enqueue(key: string, entry: DraftWrite) {
    const previous = this.latest.get(key);
    this.latest.set(key, entry);
    const operation = (this.writes.get(key) ?? Promise.resolve()).catch(() => {}).then(async () => {
      try {
        const pending = previous?.failed ? previous.value : undefined;
        entry.value ??= entry.transform!(pending ?? await this.storage.getItem(key));
        await this.storage.setItem(key, entry.value);
        if (this.latest.get(key) === entry) this.latest.delete(key);
      } catch (error) {
        entry.failed = true;
        throw error;
      }
    });
    this.writes.set(key, operation);
    const release = () => { if (this.writes.get(key) === operation) this.writes.delete(key); };
    void operation.then(release, release);
    return operation;
  }

  retry(key: string, value: string) {
    const entry = this.latest.get(key);
    return entry?.value === value && !entry.transform ? this.enqueue(key, entry) : Promise.resolve();
  }
}
