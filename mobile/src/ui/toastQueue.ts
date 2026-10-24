export type Toast = { text: string; scope?: string; duration?: number; tone?: 'done' | 'undo' | 'error' | 'waiting'; undo?: () => void; commit?: () => void; retry?: () => void };
export type ToastEntry = Toast & { id: number };
export type ToastAction = 'commit' | 'undo' | 'retry';

/** Entries stay mounted while covered; removing an entry consumes its action once. */
export class ToastQueue {
  items: ToastEntry[] = [];
  private nextId = 0;

  add(toast: Toast) {
    const previous = this.items;
    this.items = [...previous.filter(item => !(item.tone === 'undo' && toast.tone === 'undo')), { ...toast, id: ++this.nextId }].slice(-2);
    const evicted = previous.filter(item => !this.items.some(next => next.id === item.id));
    evicted.forEach(item => item.commit?.());
  }

  finish(id: number, action: ToastAction) {
    const entry = this.items.find(item => item.id === id);
    if (!entry) return;
    this.items = this.items.filter(item => item.id !== id);
    entry[action]?.();
  }

  clearScope(scope: string) {
    // Account changes leave durable held work for that account's next session.
    this.items = this.items.filter(item => item.scope !== scope);
  }
}
