/** Small colour helpers for drawing on the canvas. */
export type Rgb = readonly [number, number, number];

export const WHITE: Rgb = [255, 255, 255];
export const BLACK: Rgb = [0, 0, 0];

export function parseHex(hex: string): Rgb {
  const value = Number.parseInt(hex.trim().slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

export const rgba = (colour: Rgb, alpha: number) =>
  `rgba(${colour.map(Math.round).join(',')},${Math.max(0, Math.min(1, alpha))})`;

export const lighten = ([r, g, b]: Rgb, amount: number): Rgb => [
  r + (255 - r) * amount,
  g + (255 - g) * amount,
  b + (255 - b) * amount,
];

export const darken = ([r, g, b]: Rgb, amount: number): Rgb => [
  r * (1 - amount),
  g * (1 - amount),
  b * (1 - amount),
];

export interface Palette {
  accent: Rgb;
  soft: Rgb;
  deep: Rgb;
  background: Rgb;
  cream: Rgb;
  ink: Rgb;
}

/** Reads the drawing colours from the design tokens, so the scene follows src/styles/tokens.css. */
export function readPalette(): Palette {
  const styles = getComputedStyle(document.documentElement);
  const token = (name: string) => parseHex(styles.getPropertyValue(`--color-${name}`));
  return {
    accent: token('accent'),
    soft: token('soft'),
    deep: token('deep'),
    background: token('bg'),
    cream: token('cream'),
    ink: token('ink'),
  };
}
