/** Smooth step from 0 to 1. */
export const ease = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));

/** Repeatable random numbers from 0 to 1, so the scene looks the same on every visit. */
export function createRandom(seed: number) {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

/** Turns a point around the vertical and then the horizontal axis. */
export function rotate(
  { x, y, z }: { x: number; y: number; z: number },
  aroundY: number,
  aroundX: number,
) {
  const turnedX = x * Math.cos(aroundY) + z * Math.sin(aroundY);
  const depth = -x * Math.sin(aroundY) + z * Math.cos(aroundY);
  return {
    x: turnedX,
    y: y * Math.cos(aroundX) - depth * Math.sin(aroundX),
    z: y * Math.sin(aroundX) + depth * Math.cos(aroundX),
  };
}
