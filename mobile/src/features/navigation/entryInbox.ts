import type { EntryTarget } from './entryTarget';

export type PendingEntry = { key: string; target: EntryTarget; userId?: string; notification: boolean };
type Saved = { pending?: PendingEntry; receipts: string[] };
type Storage = { getItem: (key: string) => Promise<string | null>; setItem: (key: string, value: string) => Promise<void> };
const key = 'brief:pending-entry';

/** Serial persistence prevents late boot reads or acknowledgements erasing newer taps. */
export class EntryInbox {
  private state: Saved = { receipts: [] };
  private writing = Promise.resolve();
  private storage: Storage;
  constructor(storage: Storage) { this.storage = storage; }

  async load() {
    try {
      const raw = await this.storage.getItem(key); const saved = JSON.parse(raw ?? '{}');
      const entry = saved?.pending; const target = entry?.target;
      const validTarget = target && (['capture', 'inbox'].includes(target.type) || ['question', 'brief', 'chat', 'project'].includes(target.type) && typeof target.id === 'string' && /^[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12}$/i.test(target.id));
      const valid = validTarget && typeof entry.key === 'string' && typeof entry.notification === 'boolean' && (entry.userId === undefined || typeof entry.userId === 'string');
      this.state = { pending: valid ? entry : undefined, receipts: Array.isArray(saved?.receipts) ? saved.receipts.filter((id: unknown) => typeof id === 'string').slice(-32) : [] };
    } catch { this.state = { receipts: [] }; }
    return this.state.pending;
  }

  enqueue(entry: PendingEntry) {
    return this.change(state => state.pending?.key === entry.key || entry.notification && state.receipts.includes(entry.key) ? state : { ...state, pending: entry });
  }

  consume(entryKey: string) {
    return this.change(state => state.pending?.key !== entryKey ? state : { pending: undefined, receipts: state.pending.notification ? [...state.receipts, entryKey].slice(-32) : state.receipts });
  }

  private change(update: (state: Saved) => Saved) {
    const operation = this.writing.catch(() => {}).then(async () => {
      const next = update(this.state);
      await this.storage.setItem(key, JSON.stringify(next));
      this.state = next;
      return next.pending;
    });
    this.writing = operation.then(() => {});
    return operation;
  }
}
