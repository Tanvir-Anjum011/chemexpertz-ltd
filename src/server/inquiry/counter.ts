/**
 * Counts recent inquiries for the whole site. Cloudflare runs the site in many places at once; this counter exists
 * only once, so the limits hold wherever a visitor connects. It keeps the time and the address of each accepted
 * inquiry, nothing else, and forgets both soon after they stop counting.
 */
import { DurableObject } from 'cloudflare:workers';
import { isWithinLimits, REMEMBER_FOR, type PastInquiry } from './limits';

export class InquiryCounter extends DurableObject {
  readonly #sql = this.ctx.storage.sql;

  /** Counts one more inquiry. Returns false, without counting it, when there were too many. */
  async allow(visitor: string) {
    const now = Date.now();
    this.#forgetOld(now);
    const past = this.#sql.exec<PastInquiry>('SELECT visitor, at FROM inquiries').toArray();
    if (!isWithinLimits(past, visitor, now)) return false;
    this.#sql.exec('INSERT INTO inquiries (visitor, at) VALUES (?, ?)', visitor, now);
    await this.ctx.storage.setAlarm(now + REMEMBER_FOR);
    return true;
  }

  /** Cloudflare calls this at the time set above, so nothing stays behind after the last inquiry. */
  override alarm() {
    this.#forgetOld(Date.now());
  }

  #forgetOld(now: number) {
    this.#sql.exec(
      'CREATE TABLE IF NOT EXISTS inquiries (visitor TEXT NOT NULL, at INTEGER NOT NULL)',
    );
    this.#sql.exec('DELETE FROM inquiries WHERE at <= ?', now - REMEMBER_FOR);
  }
}
