type Storage = { getItem: (key: string) => Promise<string | null>; setItem: (key: string, value: string) => Promise<void> };

/** Serialize by key so slow photo writes cannot land after a newer draft. */
export class DraftStorage {
  private writes = new Map<string, Promise<void>>();
  private latest = new Map<string, string>();
  private storage: Storage;
  constructor(storage: Storage) { this.storage = storage; }

  async read(key: string) {
    await this.writes.get(key)?.catch(() => {});
    return this.storage.getItem(key);
  }

  write(key: string, value: string) {
    this.latest.set(key, value);
    const operation = (this.writes.get(key) ?? Promise.resolve()).catch(() => {}).then(() => this.storage.setItem(key, value));
    this.writes.set(key, operation);
    const release = () => { if (this.writes.get(key) === operation) this.writes.delete(key); };
    void operation.then(() => { release(); if (this.latest.get(key) === value) this.latest.delete(key); }, release);
    return operation;
  }

  retry(key: string, value: string) {
    return this.latest.get(key) === value ? this.write(key, value) : Promise.resolve();
  }
}
