/** Only time spent visible and interactive consumes a toast's window. */
export class ToastClock {
  remaining: number;
  private startedAt: number | null = null;

  constructor(duration: number) { this.remaining = Math.max(0, duration); }

  resume(now: number) { if (this.startedAt === null) this.startedAt = now; }

  pause(now: number) {
    if (this.startedAt === null) return;
    this.remaining = Math.max(0, this.remaining - Math.max(0, now - this.startedAt));
    this.startedAt = null;
  }
}
