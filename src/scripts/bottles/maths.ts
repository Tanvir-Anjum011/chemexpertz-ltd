/** Small helpers for movement. */
export const clamp = (value: number, low = 0, high = 1) => Math.min(high, Math.max(low, value));

/** Slow at both ends, for a value that runs from 0 to 1. */
export function ease(value: number) {
  const t = clamp(value);
  return t * t * t * (t * (t * 6 - 15) + 10);
}

export const mix = (from: number, to: number, share: number) => from + (to - from) * share;

export const wrap = (value: number, length: number) => ((value % length) + length) % length;
