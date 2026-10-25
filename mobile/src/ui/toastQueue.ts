export type Toast = { text: string; names?: string[]; icon?: 'projects' | 'archive' | 'drop' | 'sortKind'; scope?: string; duration?: number; tone?: 'done' | 'undo' | 'error' | 'waiting' | 'update'; version?: string; undo?: () => void; commit?: () => void; retry?: () => void; answer?: () => void; notes?: () => void; later?: () => void };
export type ToastEntry = Toast & { id: number };
export type ToastAction = 'commit' | 'undo' | 'retry' | 'answer' | 'notes' | 'later';

/** Entries stay mounted while covered; removing an entry consumes its action once. */
export class ToastQueue {
  items: ToastEntry[] = [];
  private nextId = 0;
  private deferredVersions = new Set<string>();

  restoreDeferredVersions(versions: string[]) {
    versions.forEach(version => this.deferredVersions.add(version));
    this.items = this.items.filter(item => item.tone !== 'update' || !item.version || !this.deferredVersions.has(item.version));
  }

  get deferred() { return [...this.deferredVersions]; }

  add(toast: Toast) {
    if (toast.tone === 'update' && toast.version && this.deferredVersions.has(toast.version)) return;
    const previous = this.items;
    this.items = [...previous.filter(item => !(item.tone === 'undo' && toast.tone === 'undo')), { ...toast, id: ++this.nextId }].slice(-2);
    const evicted = previous.filter(item => !this.items.some(next => next.id === item.id));
    evicted.forEach(item => item.commit?.());
  }

  finish(id: number, action: ToastAction) {
    const entry = this.items.find(item => item.id === id);
    if (!entry) return;
    if (action === 'later' && entry.version) this.deferredVersions.add(entry.version);
    if (action === 'notes') { entry.notes?.(); return; }
    this.items = this.items.filter(item => item.id !== id);
    entry[action]?.();
    if (action === 'undo' && entry.undo && !this.items.some(item => item.id > id)) this.add({ text: 'restored', duration: 1000, scope: entry.scope });
  }

  clearScope(scope: string) {
    // Account changes leave durable held work for that account's next session.
    this.items = this.items.filter(item => item.scope !== scope);
  }
}
