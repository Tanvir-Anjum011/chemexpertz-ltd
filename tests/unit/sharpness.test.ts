import { describe, expect, it } from 'vitest';
import { Sharpness } from '../../src/scripts/bottles/sharpness';

/** Draws for a while on a pretend computer; `cost` gives the time of a picture at a sharpness. */
function draw(cost: (share: number) => number, pictures = 600) {
  const sharpness = new Sharpness();
  let changes = 0;
  for (let i = 0; i < pictures; i++) {
    if (sharpness.measure(cost(sharpness.share))) changes += 1;
  }
  return { share: sharpness.share, changes };
}

describe('Sharpness', () => {
  it('leaves a fast computer alone', () => {
    expect(draw(() => 16.7)).toEqual({ share: 1, changes: 0 });
  });

  it('draws fewer pixels where that makes the picture smoother', () => {
    const slow = draw((share) => 8 + 40 * share ** 2);
    expect(slow.share).toBeLessThan(1);
    expect(slow.share).toBeGreaterThanOrEqual(0.5);
  });

  it('stays sharp where fewer pixels do not help, like on a phone that saves power', () => {
    expect(draw(() => 33.3)).toEqual({ share: 1, changes: 2 });
  });

  it('ignores the long break after another tab was open', () => {
    const sharpness = new Sharpness();
    for (let i = 0; i < 300; i++) sharpness.measure(i % 10 === 0 ? 60_000 : 16);
    expect(sharpness.share).toBe(1);
  });
});
