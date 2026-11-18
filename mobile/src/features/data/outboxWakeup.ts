/** Coalesce wakeups while the writer is active. A snapshot refresh runs independently. */
export class OutboxWakeup {
  private busy = false;
  private next?: () => Promise<void>;

  async run(write: () => Promise<boolean>, refresh: () => void) {
    this.next = async () => { if (await write()) refresh(); };
    if (this.busy) return;
    this.busy = true;
    try {
      while (this.next) {
        const work = this.next;
        this.next = undefined;
        await work();
      }
    } finally {
      this.busy = false;
    }
  }
}
