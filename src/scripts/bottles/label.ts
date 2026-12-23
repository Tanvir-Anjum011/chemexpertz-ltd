/**
 * Prints a product's name on the blank label of a rendered bottle. The flat label is bent around the glass
 * exactly as the camera of the renders saw it, and laid over the paper so its shading shows through.
 */
import { createCanvas } from './pictures';

/** All pictures of a bottle share this frame, in pixels. */
export const FRAME = { width: 700, height: 1360 };

/** Centimetres on the bottle to pixels in the frame: the camera stood 19 cm away, 3.7 cm high. */
function project(x: number, y: number, z: number) {
  const up = y - 3.7;
  const near = z - 19;
  const depth = up * -0.07192 + near * -0.99741;
  const lens = FRAME.height / 2 / Math.tan(0.13614) / depth;
  return {
    x: FRAME.width / 2 + x * lens,
    y: FRAME.height / 2 - (up * 0.99741 - near * 0.07192) * lens,
  };
}

const RADIUS = 1.212;
const TOP = 2.62;
const BOTTOM = 0.78;
const TURN = 1.4; // how far around the bottle the print reaches to each side, in radians
const SLICES = 70;
const SCALE = 260; // pixels of the flat label for one centimetre
const WIDTH = Math.round(2 * TURN * RADIUS * SCALE);
const HEIGHT = Math.round((TOP - BOTTOM) * SCALE);

const INK = '#232023';
const TEXT_FONT = '"Inter Tight Variable", Inter, system-ui, sans-serif';
const CODE_FONT = '"DM Mono", ui-monospace, monospace';

/** Every way to set the words in up to three lines, keeping their order. */
function* arrangements(words: string[], lines = 3): Generator<string[]> {
  yield [words.join(' ')];
  if (lines === 1) return;
  for (let cut = 1; cut < words.length; cut++) {
    for (const rest of arrangements(words.slice(cut), lines - 1)) {
      yield [words.slice(0, cut).join(' '), ...rest];
    }
  }
}

/** The arrangement that allows the largest letters inside the given box. */
function fit(context: CanvasRenderingContext2D, name: string, width: number, height: number) {
  let best = { size: 0, lines: [name] };
  context.font = `600 100px ${TEXT_FONT}`;
  for (const lines of arrangements(name.split(' '))) {
    const widest = Math.max(...lines.map((line) => context.measureText(line).width));
    const size = Math.min((width / widest) * 100, height / (lines.length * 1.02), 104);
    if (size > best.size * 1.02) best = { size, lines };
  }
  return best;
}

function drawBarcode(context: CanvasRenderingContext2D, x: number, y: number, seed: string) {
  let value = [...seed].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) % 9973, 7);
  let offset = 0;
  while (offset < 190) {
    value = (value * 137 + 71) % 9973;
    const bar = 2 + (value % 4) * 1.6;
    context.fillRect(x, y + offset, 44, bar);
    offset += bar + 2.4 + (value % 3) * 1.7;
  }
}

function drawFlatLabel(name: string, note: string) {
  const { canvas, context } = createCanvas(WIDTH, HEIGHT);
  const centre = WIDTH / 2 + 34;
  context.fillStyle = INK;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  drawBarcode(context, WIDTH / 2 - 262, HEIGHT / 2 - 96, name);
  const { size, lines } = fit(context, name, 372, note ? 240 : 270);
  context.font = `600 ${size}px ${TEXT_FONT}`;
  context.letterSpacing = `${-0.035 * size}px`;
  const middle = HEIGHT / 2 - (note ? 26 : 0);
  lines.forEach((line, index) => {
    context.fillText(line, centre, middle + (index - (lines.length - 1) / 2) * size * 1.02);
  });
  if (note) {
    context.font = `500 27px ${CODE_FONT}`;
    context.letterSpacing = '1.5px';
    context.fillText(note.toUpperCase(), centre, middle + (lines.length * size * 1.02) / 2 + 40);
  }
  return canvas;
}

/** Returns a copy of the picture with the name printed on its label. */
export function printLabel(picture: HTMLImageElement, name: string, note: string) {
  const { canvas, context } = createCanvas(picture.naturalWidth, picture.naturalHeight);
  context.drawImage(picture, 0, 0);
  context.scale(canvas.width / FRAME.width, canvas.height / FRAME.height);
  context.globalCompositeOperation = 'multiply';
  context.globalAlpha = 0.94;
  const flat = drawFlatLabel(name, note);
  const slice = WIDTH / SLICES;
  for (let index = 0; index < SLICES; index++) {
    const angle = (at: number) => (at / SLICES - 0.5) * 2 * TURN;
    const from = angle(index);
    const to = angle(index + 1);
    const top = project(Math.sin(from) * RADIUS, TOP, Math.cos(from) * RADIUS);
    const bottom = project(Math.sin(from) * RADIUS, BOTTOM, Math.cos(from) * RADIUS);
    const next = project(Math.sin(to) * RADIUS, TOP, Math.cos(to) * RADIUS);
    const width = next.x - top.x;
    if (width <= 0) continue;
    context.drawImage(
      flat,
      index * slice,
      0,
      slice,
      HEIGHT,
      top.x,
      top.y,
      width + 0.4,
      bottom.y - top.y,
    );
  }
  return canvas;
}
