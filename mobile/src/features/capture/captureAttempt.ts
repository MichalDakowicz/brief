/** Failed saves retry the same row IDs; overlapping taps never build another drop. */
export class CaptureAttempt<T> {
  private busy = false;
  private plan?: { key: string; value: T };
  get pending() { return this.busy; }

  async run(key: string, build: () => T, save: (value: T) => Promise<void>): Promise<T | undefined> {
    if (this.busy) return;
    this.busy = true;
    try {
      if (this.plan?.key !== key) this.plan = { key, value: build() };
      const value = this.plan.value;
      await save(value);
      this.plan = undefined;
      return value;
    } finally { this.busy = false; }
  }
}
