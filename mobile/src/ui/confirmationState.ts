export type ConfirmationOptions = { title: string; body: string; names?: string[]; keep?: string; action?: string; signout?: boolean };
export type ConfirmationEntry = ConfirmationOptions & { id: number; answer?: boolean; resolve: (answer: boolean) => void };

/** A decision takes effect only after its own sheet has left. */
export class ConfirmationState {
  current: ConfirmationEntry | null = null;
  private nextId = 0;

  request(options: ConfirmationOptions) {
    this.cancel();
    return new Promise<boolean>(resolve => { this.current = { ...options, id: ++this.nextId, resolve }; });
  }

  answer(id: number, answer: boolean) {
    if (!this.current || this.current.id !== id || this.current.answer !== undefined) return;
    this.current = { ...this.current, answer };
  }

  finish(id: number) {
    if (this.current?.id !== id) return;
    const entry = this.current; this.current = null;
    entry.resolve(entry.answer ?? false);
  }

  cancel() {
    const entry = this.current; this.current = null;
    entry?.resolve(false);
  }
}
