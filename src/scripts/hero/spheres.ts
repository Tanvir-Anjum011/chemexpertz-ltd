/** Matte spheres, shaded once and then drawn as pictures: much cheaper than shading every ball. */
import { darken, lighten, rgba, type Palette, type Rgb } from './colour';

export type SphereTone = 'cream' | 'accent' | 'accentDark' | 'soft' | 'pellet';
export type Spheres = Record<SphereTone, HTMLCanvasElement>;

const RADIUS = 48;
const PELLET: Rgb = [236, 228, 207];

function shade(colour: Rgb): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = RADIUS * 2;
  const context = canvas.getContext('2d');
  if (!context) return canvas;

  const body = context.createRadialGradient(
    RADIUS * 0.66,
    RADIUS * 0.6,
    RADIUS * 0.06,
    RADIUS,
    RADIUS,
    RADIUS,
  );
  body.addColorStop(0, rgba(lighten(colour, 0.7), 1));
  body.addColorStop(0.38, rgba(lighten(colour, 0.12), 1));
  body.addColorStop(0.82, rgba(colour, 1));
  body.addColorStop(1, rgba(darken(colour, 0.3), 1));
  context.fillStyle = body;
  context.beginPath();
  context.arc(RADIUS, RADIUS, RADIUS - 0.5, 0, Math.PI * 2);
  context.fill();

  context.globalCompositeOperation = 'source-atop';
  const rim = context.createRadialGradient(
    RADIUS * 1.3,
    RADIUS * 1.4,
    RADIUS * 0.2,
    RADIUS,
    RADIUS,
    RADIUS * 1.05,
  );
  rim.addColorStop(0.6, 'rgba(255,255,255,0)');
  rim.addColorStop(1, 'rgba(255,255,255,.3)');
  context.fillStyle = rim;
  context.fillRect(0, 0, RADIUS * 2, RADIUS * 2);
  return canvas;
}

export const createSpheres = (palette: Palette): Spheres => ({
  cream: shade(palette.cream),
  accent: shade(palette.accent),
  accentDark: shade(darken(palette.accent, 0.18)),
  soft: shade(lighten(palette.soft, 0.15)),
  pellet: shade(PELLET),
});

export function drawSphere(
  context: CanvasRenderingContext2D,
  sphere: HTMLCanvasElement,
  x: number,
  y: number,
  radius: number,
  alpha: number,
) {
  if (radius < 0.6 || alpha <= 0.01) return;
  const before = context.globalAlpha;
  context.globalAlpha = before * alpha;
  context.drawImage(sphere, x - radius, y - radius, radius * 2, radius * 2);
  context.globalAlpha = before;
}
