import type { Mutation } from './DataProvider';

/** Publish only durable mutations, and derive each change after earlier writes. */
export class DurableOutbox {
  items: Mutation[] = [];
  private writes: Promise<void> = Promise.resolve();
  private publishing = true;
  private persist: (items: Mutation[]) => Promise<void>;
  private publish: (items: Mutation[]) => void;
  constructor(persist: (items: Mutation[]) => Promise<void>, publish: (items: Mutation[]) => void) { this.persist = persist; this.publish = publish; }

  restore(items: Mutation[]) { this.items = items; if (this.publishing) this.publish(items); }
  pause() { this.publishing = false; }
  resume() { this.publishing = true; }

  change(update: (items: Mutation[]) => Mutation[]) {
    const operation = this.writes.catch(() => {}).then(async () => {
      const next = update(this.items);
      await this.persist(next);
      this.items = next; if (this.publishing) this.publish(next);
    });
    this.writes = operation;
    return operation;
  }

  async settled() { await this.writes.catch(() => {}); }
}
