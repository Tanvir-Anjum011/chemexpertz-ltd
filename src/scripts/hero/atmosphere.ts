/** Soft fog along the bottom of the scene and fine drifting dust. */
import { lighten, rgba, WHITE, type Palette } from './colour';
import { createRandom } from './maths';

const random = createRandom(7);

const fogBanks = Array.from({ length: 9 }, () => ({
  x: random(),
  y: 0.72 + random() * 0.3,
  radius: 0.22 + random() * 0.2,
  speed: 0.02 + random() * 0.03,
  phase: random() * Math.PI * 2,
}));

const dustGrains = Array.from({ length: 36 }, () => ({
  x: random(),
  y: random(),
  radius: 0.6 + random() * 1.8,
  speed: 0.004 + random() * 0.01,
  phase: random() * Math.PI * 2,
  coloured: random() < 0.5,
}));

export function drawFog(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  time: number,
  palette: Palette,
) {
  const colour = lighten(palette.background, 0.6);
  for (const bank of fogBanks) {
    const x = (bank.x + Math.sin(time * bank.speed + bank.phase) * 0.06) * width;
    const y = bank.y * height;
    const radius = bank.radius * Math.max(width, height * 0.8);
    const gradient = context.createRadialGradient(x, y, radius * 0.05, x, y, radius);
    gradient.addColorStop(0, rgba(colour, 0.62));
    gradient.addColorStop(1, rgba(colour, 0));
    context.fillStyle = gradient;
    context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }
}

export function drawDust(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  time: number,
  seconds: number,
  palette: Palette,
) {
  for (const grain of dustGrains) {
    grain.y -= grain.speed * seconds;
    if (grain.y < -0.02) grain.y = 1.02;
    context.fillStyle = rgba(grain.coloured ? palette.accent : WHITE, 0.4);
    context.beginPath();
    context.arc(
      (grain.x + Math.sin(time * 0.3 + grain.phase) * 0.01) * width,
      grain.y * height,
      grain.radius,
      0,
      Math.PI * 2,
    );
    context.fill();
  }
}
