/** How many inquiries are accepted, so the form cannot be used to flood the company's inbox. */
const MINUTE = 60_000;
const PER_VISITOR = { inquiries: 5, within: 10 * MINUTE };
const OVERALL = { inquiries: 60, within: 60 * MINUTE };

/** Inquiries older than this no longer count for any limit. */
export const REMEMBER_FOR = OVERALL.within;

export interface PastInquiry {
  visitor: string;
  at: number;
}

export function isWithinLimits(past: PastInquiry[], visitor: string, now: number) {
  const since = (time: number) => past.filter(({ at }) => now - at < time);
  const own = since(PER_VISITOR.within).filter((inquiry) => inquiry.visitor === visitor);
  return own.length < PER_VISITOR.inquiries && since(OVERALL.within).length < OVERALL.inquiries;
}

/**
 * Who counts as one visitor. A home or office with IPv6 owns all addresses that share the first half, so only
 * that half is used; otherwise anyone could start again with a new address for every message.
 */
export function visitorKey(address: string) {
  if (!address.includes(':')) return address;
  if (address.includes('.')) return address.slice(address.lastIndexOf(':') + 1); // IPv4 written as IPv6
  const [start = '', end = ''] = address.toLowerCase().split('::');
  const first = start.split(':').filter(Boolean);
  const last = end.split(':').filter(Boolean);
  const zeros = Array<string>(Math.max(0, 8 - first.length - last.length)).fill('0');
  return [...first, ...zeros, ...last]
    .slice(0, 4)
    .map((group) => group.replace(/^0+(?=.)/, ''))
    .join(':');
}
