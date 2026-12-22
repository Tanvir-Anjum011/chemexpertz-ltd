/**
 * Limits how often something may happen: at most `limit` times per `windowMs` for each key.
 * Counts live in this server's memory. If the site ever runs on several servers, or on a
 * platform without a lasting process, use the platform's rate limiting (docs/DEPLOYMENT.md).
 */
export class RateLimiter {
  readonly #hits = new Map<string, number[]>();

  constructor(
    private readonly limit: number,
    private readonly windowMs: number,
    private readonly maxKeys = 10_000,
  ) {}

  /** Records an attempt. Returns false when the key has used up its attempts. */
  allow(key: string, now = Date.now()): boolean {
    const recent = (this.#hits.get(key) ?? []).filter((time) => now - time < this.windowMs);
    if (recent.length >= this.limit) {
      this.#hits.set(key, recent);
      return false;
    }
    if (!this.#hits.has(key) && this.#hits.size >= this.maxKeys) this.#removeOld(now);
    if (!this.#hits.has(key) && this.#hits.size >= this.maxKeys) return false;
    recent.push(now);
    this.#hits.set(key, recent);
    return true;
  }

  #removeOld(now: number) {
    for (const [key, times] of this.#hits) {
      if (times.every((time) => now - time >= this.windowMs)) this.#hits.delete(key);
    }
  }
}
