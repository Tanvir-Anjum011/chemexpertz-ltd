/** Draws one sample vial: glass body, contents, label and the metal cap that lifts off. */
import { nameLines } from '../../lib/products';
import { BLACK, darken, lighten, parseHex, rgba, WHITE, type Palette, type Rgb } from './colour';
import type { VialShape } from './geometry';
import { ease } from './maths';
import { drawSphere, type Spheres } from './spheres';

export interface SceneProduct {
  name: string;
  code: string;
  monograph: string;
  colour: string;
  pellets: boolean;
}

export interface VialState {
  /** 0 closed to 1 fully open. */
  open: number;
  /** Seconds since this product's turn began; drives the light that sweeps over the glass. */
  seconds: number;
  time: number;
}

interface Drawing {
  context: CanvasRenderingContext2D;
  shape: VialShape;
  palette: Palette;
}

type Stops = [offset: number, colour: string][];

const SANS = '"Inter Tight Variable", Arial, sans-serif';
const MONO = '"DM Mono", monospace';
const BARCODE: [position: number, width: number][] = [
  [0, 1.2],
  [2, 0.7],
  [3.4, 0.7],
  [5, 1.2],
  [6.8, 0.7],
  [8, 1.2],
  [9.8, 0.7],
  [11, 0.7],
  [12.4, 1.2],
];
const METAL: Stops = [
  [0, '#8b8f8a'],
  [0.14, '#e9ebe8'],
  [0.32, '#b6bab4'],
  [0.52, '#f7f8f6'],
  [0.72, '#a4a8a2'],
  [0.9, '#dde0dc'],
  [1, '#7d817c'],
];

function acrossGradient(
  context: CanvasRenderingContext2D,
  left: number,
  right: number,
  stops: Stops,
) {
  const gradient = context.createLinearGradient(left, 0, right, 0);
  for (const [offset, colour] of stops) gradient.addColorStop(offset, colour);
  return gradient;
}

/** Darkens both sides, so a flat area looks round. */
const roundShade = (left: number, right: number): Stops => [
  [0, rgba(BLACK, left)],
  [0.25, rgba(BLACK, 0)],
  [0.75, rgba(BLACK, 0)],
  [1, rgba(BLACK, right)],
];

function fillEllipse(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  radiusX: number,
  radiusY: number,
) {
  context.beginPath();
  context.ellipse(x, y, radiusX, radiusY, 0, 0, Math.PI * 2);
  context.fill();
}

function fillRounded(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
) {
  context.beginPath();
  context.roundRect(x, y, width, height, radius);
  context.fill();
}

function traceGlass({ context, shape }: Drawing) {
  const { centreX, bottom, bodyWidth, shoulderHeight, neckWidth } = shape;
  const { bodyTop, shoulderTop, neckTop } = shape;
  const [bodyLeft, bodyRight] = [centreX - bodyWidth / 2, centreX + bodyWidth / 2];
  const [neckLeft, neckRight] = [centreX - neckWidth / 2, centreX + neckWidth / 2];
  const corner = bodyWidth * 0.12;
  const curve = shoulderHeight * 0.45;

  context.beginPath();
  context.moveTo(neckLeft, neckTop);
  context.lineTo(neckLeft, shoulderTop);
  context.bezierCurveTo(
    neckLeft,
    shoulderTop + curve,
    bodyLeft,
    bodyTop - curve,
    bodyLeft,
    bodyTop,
  );
  context.lineTo(bodyLeft, bottom - corner);
  context.quadraticCurveTo(bodyLeft, bottom, bodyLeft + corner, bottom);
  context.lineTo(bodyRight - corner, bottom);
  context.quadraticCurveTo(bodyRight, bottom, bodyRight, bottom - corner);
  context.lineTo(bodyRight, bodyTop);
  context.bezierCurveTo(
    bodyRight,
    bodyTop - curve,
    neckRight,
    shoulderTop + curve,
    neckRight,
    shoulderTop,
  );
  context.lineTo(neckRight, neckTop);
  context.closePath();
}

function drawShadow({ context, shape, palette }: Drawing) {
  const { centreX, bodyWidth } = shape;
  const y = shape.bottom + shape.height * 0.012;
  const gradient = context.createRadialGradient(centreX, y, 2, centreX, y, bodyWidth * 0.85);
  gradient.addColorStop(0, rgba(palette.ink, 0.22));
  gradient.addColorStop(1, rgba(palette.ink, 0));
  context.fillStyle = gradient;
  fillEllipse(context, centreX, y, bodyWidth * 0.85, bodyWidth * 0.13);
}

function drawContents(drawing: Drawing, product: SceneProduct, spheres: Spheres) {
  const { context, shape } = drawing;
  const { centreX, bottom, bodyWidth } = shape;
  const left = centreX - bodyWidth / 2;
  const right = centreX + bodyWidth / 2;
  const top = bottom - shape.bodyHeight * 0.36;

  if (product.pellets) {
    const radius = bodyWidth * 0.052;
    let row = 0;
    for (let y = bottom - radius * 0.9; y > top; y -= radius * 1.72) {
      for (let x = left + radius + (row % 2 ? radius : 0); x < right; x += radius * 2.02) {
        drawSphere(context, spheres.pellet, x, y, radius, 1);
      }
      row++;
    }
    return;
  }
  const colour: Rgb = parseHex(product.colour);
  context.fillStyle = rgba(colour, 1);
  context.fillRect(left, top, bodyWidth, bottom - top);
  context.fillStyle = acrossGradient(context, left, right, roundShade(0.18, 0.22));
  context.fillRect(left, top, bodyWidth, bottom - top);
  context.fillStyle = rgba(lighten(colour, 0.35), 1);
  fillEllipse(context, centreX, top, bodyWidth / 2, bodyWidth * 0.07);
}

function drawLabel({ context, shape, palette }: Drawing, product: SceneProduct) {
  const { centreX, bodyWidth, height } = shape;
  const left = centreX - bodyWidth / 2;
  const top = shape.bodyTop + shape.bodyHeight * 0.14;
  const labelHeight = shape.bodyHeight * 0.46;
  const textLeft = centreX - bodyWidth * 0.36;
  const small = height * 0.032;
  const headLine = top + labelHeight * 0.17;

  context.fillStyle = '#fff';
  context.fillRect(left, top, bodyWidth, labelHeight);
  context.fillStyle = acrossGradient(context, left, left + bodyWidth, roundShade(0.16, 0.18));
  context.fillRect(left, top, bodyWidth, labelHeight);

  context.fillStyle = rgba(palette.deep, 1);
  fillRounded(context, textLeft, headLine - small * 0.8, small * 1.6, small * 1.6, small * 0.36);
  context.fillStyle = '#fff';
  context.font = `600 ${small * 0.7}px ${SANS}`;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText('CX', textLeft + small * 0.8, headLine + small * 0.04);

  const codeFont = `400 ${small * 0.72}px ${MONO}`;
  context.textAlign = 'left';
  context.font = codeFont;
  context.fillStyle = rgba(palette.ink, 0.62);
  context.fillText('SAMPLE', textLeft + small * 2.1, headLine);
  context.fillText(product.monograph.replaceAll('/', ' / '), textLeft, top + labelHeight * 0.87);

  context.fillStyle = rgba(palette.ink, 0.85);
  for (const [position, width] of BARCODE) {
    const x = centreX + bodyWidth * 0.17 + position * bodyWidth * 0.013;
    context.fillRect(x, top + labelHeight * 0.07, width * bodyWidth * 0.0065, labelHeight * 0.2);
  }

  // The name shrinks when it would not fit the label.
  const [first, second] = nameLines(product.name);
  let size = small * 1.32;
  context.font = `500 ${size}px ${SANS}`;
  const widest = Math.max(context.measureText(first).width, context.measureText(second).width);
  size *= Math.min(1, (bodyWidth * 0.72) / widest);
  context.font = `500 ${size}px ${SANS}`;
  context.fillStyle = rgba(palette.ink, 1);
  context.fillText(first, textLeft, top + labelHeight * 0.47);
  context.fillText(second, textLeft, top + labelHeight * 0.47 + size * 1.15);
}

/** A band of light that crosses the glass once, early in each product's turn. */
function drawSweep({ context, shape }: Drawing, seconds: number) {
  const progress = (seconds - 0.8) / 1.4;
  if (progress <= 0 || progress >= 1) return;
  const { centreX, bodyWidth, shoulderTop, bottom } = shape;
  const x = centreX - bodyWidth * 0.8 + progress * bodyWidth * 1.6;
  context.fillStyle = acrossGradient(context, x - bodyWidth * 0.2, x + bodyWidth * 0.2, [
    [0, rgba(WHITE, 0)],
    [0.5, rgba(WHITE, 0.5)],
    [1, rgba(WHITE, 0)],
  ]);
  context.fillRect(centreX - bodyWidth / 2, shoulderTop, bodyWidth, bottom - shoulderTop);
}

function drawHighlights({ context, shape, palette }: Drawing, open: number) {
  const { centreX, bottom, bodyWidth, bodyHeight, bodyTop, neckWidth, neckTop, height } = shape;
  context.fillStyle = rgba(WHITE, 0.62);
  fillRounded(
    context,
    centreX - bodyWidth * 0.39,
    bodyTop + bodyHeight * 0.04,
    bodyWidth * 0.045,
    bodyHeight * 0.84,
    bodyWidth * 0.02,
  );
  context.fillStyle = rgba(WHITE, 0.35);
  fillRounded(
    context,
    centreX + bodyWidth * 0.34,
    bodyTop + bodyHeight * 0.1,
    bodyWidth * 0.022,
    bodyHeight * 0.7,
    bodyWidth * 0.01,
  );
  context.strokeStyle = rgba(WHITE, 0.6);
  context.lineWidth = 2;
  context.beginPath();
  const baseY = bottom - bodyHeight * 0.03;
  context.ellipse(centreX, baseY, bodyWidth * 0.42, bodyWidth * 0.05, 0, 0, Math.PI);
  context.stroke();

  if (open > 0.02) {
    context.fillStyle = rgba(palette.ink, 0.3 * open);
    fillEllipse(context, centreX, neckTop, neckWidth * 0.5, neckWidth * 0.12);
    context.strokeStyle = rgba(WHITE, 0.85 * open);
    context.lineWidth = 1.5;
    context.stroke();
  }
  context.fillStyle = rgba(WHITE, 0.4);
  fillRounded(
    context,
    centreX - neckWidth * 0.56,
    neckTop - height * 0.005,
    neckWidth * 1.12,
    height * 0.035,
    height * 0.012,
  );
  context.strokeStyle = rgba(palette.ink, 0.18);
  context.lineWidth = 1;
  context.stroke();
}

function drawCap({ context, shape, palette }: Drawing, open: number) {
  const { centreX, bodyWidth, neckTop, height } = shape;
  const lift = ease(open);
  const width = bodyWidth * 0.66;
  const capHeight = height * 0.11;
  const left = centreX - width / 2;
  const top = neckTop - height * 0.045 - lift * height * 0.26;
  const middle = top + capHeight / 2;

  context.save();
  context.globalAlpha *= 1 - lift * 0.12;
  context.translate(centreX - lift * bodyWidth * 0.42, middle);
  context.rotate(-0.5 * lift);
  context.translate(-centreX, -middle);

  context.fillStyle = acrossGradient(context, left, left + width, METAL);
  fillRounded(context, left, top, width, capHeight, height * 0.01);
  context.strokeStyle = rgba(BLACK, 0.1);
  context.lineWidth = 1;
  for (let ridge = 1; ridge < 16; ridge++) {
    const x = left + (width * ridge) / 16;
    context.beginPath();
    context.moveTo(x, top + capHeight * 0.12);
    context.lineTo(x, top + capHeight * 0.86);
    context.stroke();
  }
  context.fillStyle = rgba(BLACK, 0.12);
  context.fillRect(left, top + capHeight * 0.86, width, capHeight * 0.14);

  const topWidth = bodyWidth * 0.56;
  const topHeight = height * 0.05;
  const topLeft = centreX - topWidth / 2;
  context.fillStyle = acrossGradient(context, topLeft, topLeft + topWidth, [
    [0, rgba(darken(palette.accent, 0.28), 1)],
    [0.35, rgba(lighten(palette.accent, 0.35), 1)],
    [0.62, rgba(palette.accent, 1)],
    [1, rgba(darken(palette.accent, 0.32), 1)],
  ]);
  fillRounded(context, topLeft, top - topHeight + 2, topWidth, topHeight, height * 0.012);
  context.fillStyle = rgba(WHITE, 0.5);
  fillRounded(
    context,
    centreX - topWidth * 0.42,
    top - topHeight + 4,
    topWidth * 0.84,
    topHeight * 0.22,
    topHeight * 0.11,
  );
  context.restore();
}

export function drawVial(
  context: CanvasRenderingContext2D,
  shape: VialShape,
  product: SceneProduct,
  state: VialState,
  palette: Palette,
  spheres: Spheres,
) {
  const drawing: Drawing = { context, shape, palette };
  const { centreX, bottom, bodyWidth } = shape;

  context.save();
  context.translate(centreX, bottom);
  context.rotate(Math.sin(state.time * 0.6) * 0.015);
  context.translate(-centreX, -bottom);

  drawShadow(drawing);
  traceGlass(drawing);
  context.fillStyle = acrossGradient(context, centreX - bodyWidth / 2, centreX + bodyWidth / 2, [
    [0, rgba(WHITE, 0.6)],
    [0.15, rgba(WHITE, 0.18)],
    [0.5, rgba(lighten(palette.soft, 0.3), 0.2)],
    [0.85, rgba(WHITE, 0.16)],
    [1, rgba(WHITE, 0.55)],
  ]);
  context.fill();

  context.save();
  context.clip();
  drawContents(drawing, product, spheres);
  drawLabel(drawing, product);
  drawSweep(drawing, state.seconds);
  context.restore();

  traceGlass(drawing);
  context.strokeStyle = rgba(palette.ink, 0.2);
  context.lineWidth = 1.2;
  context.stroke();
  drawHighlights(drawing, state.open);
  drawCap(drawing, state.open);
  context.restore();
}
