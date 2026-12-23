/**
 * One realistic bottle. Closed it is a single small picture. To open, it is built from layers,
 * from back to front: the stopper behind the glass, the glass with its moving liquid, and the closure,
 * which lifts off through twelve rendered moments.
 */
import type { PictureFiles } from '../../lib/bottles';
import { FRAME, printLabel } from './label';
import { clamp, ease } from './maths';
import { createCanvas, loadPicture } from './pictures';

export interface BottleData {
  name: string;
  /** Printed under the name: the monograph. */
  note: string;
  colour: string;
  closed: PictureFiles;
  glass: PictureFiles;
  top: PictureFiles;
  lift: PictureFiles;
  liquid?: PictureFiles | undefined;
}

/** Where the frame of a bottle lies on the canvas. */
export interface Place {
  x: number; // the middle
  ground: number; // the table it stands on
  scale: number; // canvas pixels for one pixel of the frame
}

/** Heights in the frame, in pixels. */
export const GROUND = 1300;
export const MOUTH = 186;
const LIP = 214; // the front edge of the mouth: what hangs below it is seen through the glass
const CENTIMETRE = 261;

const TOP_AT = { x: 90, y: 10 };
const LIFT_AT = { x: 60, y: -110, size: 580, moments: 12 };
const LIQUID_AT = { x: 30, y: 430, width: 640, height: 220 };
/** The slopes the liquid was rendered at; the glass itself shows the level liquid. */
const SLOPES = [-0.2, -0.12, -0.05, 0, 0.05, 0.12, 0.2];
const LEVEL = 3;

interface Parts {
  glass: HTMLCanvasElement;
  top: HTMLImageElement;
  lift: HTMLImageElement;
  liquid: HTMLImageElement | undefined;
  wet: ReturnType<typeof createCanvas>;
}

export class Bottle {
  readonly data: BottleData;
  #small: HTMLCanvasElement | undefined;
  #blurred: HTMLCanvasElement | undefined;
  #shadow: HTMLCanvasElement | undefined;
  #parts: Parts | undefined;
  #loading: Promise<void> | undefined;
  #failed = false;
  #slope = 0;

  constructor(data: BottleData) {
    this.data = data;
  }

  get canOpen() {
    return this.#parts !== undefined;
  }

  /** Its pictures could not be loaded: it stays closed. */
  get staysClosed() {
    return this.#failed;
  }

  async loadSmall() {
    const picture = await loadPicture(this.data.closed);
    this.#small = printLabel(picture, this.data.name, this.data.note);
    // A tiny copy, drawn large again, is a soft blur that costs nothing.
    const blurred = createCanvas(this.#small.width / 7, this.#small.height / 7);
    blurred.context.drawImage(this.#small, 0, 0, blurred.canvas.width, blurred.canvas.height);
    this.#blurred = blurred.canvas;
    this.#shadow = drawShadow(this.data.colour);
  }

  /** Loads the layers of the close-up, once. Without them the bottle simply stays closed. */
  loadParts() {
    this.#loading ??= this.#fetchParts().catch(() => {
      this.#failed = true;
    });
    return this.#loading;
  }

  async #fetchParts() {
    const { data } = this;
    const [glass, top, lift, liquid] = await Promise.all([
      loadPicture(data.glass),
      loadPicture(data.top),
      loadPicture(data.lift),
      data.liquid ? loadPicture(data.liquid) : undefined,
    ]);
    const printed = printLabel(glass, data.name, data.note);
    const wet = createCanvas(printed.width, printed.height);
    wet.context.drawImage(printed, 0, 0);
    this.#parts = { glass: printed, top, lift, liquid, wet };
  }

  drawShadow(context: CanvasRenderingContext2D, place: Place, alpha: number) {
    if (!this.#shadow) return;
    const width = FRAME.width * place.scale * 1.9;
    const height = width * 0.3;
    context.globalAlpha = alpha;
    context.drawImage(
      this.#shadow,
      place.x - width / 2,
      place.ground - height * 0.44,
      width,
      height,
    );
    context.globalAlpha = 1;
  }

  /** The closed bottle, from sharp (0) to out of focus (1). */
  drawClosed(context: CanvasRenderingContext2D, place: Place, alpha: number, blur = 0) {
    if (!this.#small || !this.#blurred) return;
    const box = frameBox(place);
    if (blur < 1) {
      context.globalAlpha = alpha * (1 - blur);
      context.drawImage(this.#small, box.x, box.y, box.width, box.height);
    }
    if (blur > 0) {
      context.globalAlpha = alpha * blur;
      context.drawImage(this.#blurred, box.x, box.y, box.width, box.height);
    }
    context.globalAlpha = 1;
  }

  /** What is seen through the glass, or behind it: draw this before anything that rises from the mouth. */
  drawBehind(context: CanvasRenderingContext2D, place: Place, open: number) {
    if (this.#parts) this.#drawClosure(context, place, open, this.#parts);
  }

  /** The glass and everything in front of it. */
  drawFront(context: CanvasRenderingContext2D, place: Place, open: number, slope: number) {
    const parts = this.#parts;
    if (!parts) return;
    this.#moveLiquid(parts, slope);
    const box = frameBox(place);
    context.drawImage(parts.wet.canvas, box.x, box.y, box.width, box.height);
    context.save();
    context.beginPath();
    // Straight after take-off the stopper still hangs in the neck; the rest is in front of the glass.
    const edge = open === 0 ? 306 : LIP;
    context.rect(
      box.x - box.width,
      box.y - box.height,
      box.width * 3,
      box.height + edge * place.scale,
    );
    context.clip();
    this.#drawClosure(context, place, open, parts);
    context.restore();
  }

  #drawClosure(context: CanvasRenderingContext2D, place: Place, open: number, parts: Parts) {
    const box = frameBox(place);
    const { scale } = place;
    if (open <= 0) {
      const { naturalWidth: width, naturalHeight: height } = parts.top;
      context.drawImage(
        parts.top,
        box.x + TOP_AT.x * scale,
        box.y + TOP_AT.y * scale,
        width * scale,
        height * scale,
      );
      return;
    }
    const alpha = 1 - ease((open - 0.6) / 0.4);
    if (alpha <= 0) return;
    const rise = open * (2 - open) * 1.75 * CENTIMETRE * scale;
    const drift = open * open * 0.95 * CENTIMETRE * scale;
    const at = clamp(open * LIFT_AT.moments - 0.5, 0, LIFT_AT.moments - 1);
    const first = Math.floor(at);
    const moment = (index: number, strength: number) => {
      const size = parts.lift.naturalHeight;
      context.globalAlpha = alpha * strength;
      context.drawImage(
        parts.lift,
        Math.min(index, LIFT_AT.moments - 1) * size,
        0,
        size,
        size,
        box.x + LIFT_AT.x * scale + drift,
        box.y + LIFT_AT.y * scale - rise,
        LIFT_AT.size * scale,
        LIFT_AT.size * scale,
      );
    };
    moment(first, 1);
    if (at > first) moment(first + 1, at - first);
    context.globalAlpha = 1;
  }

  /** Shows the liquid at a slope, by blending the two nearest rendered ones. */
  #moveLiquid({ wet, glass, liquid }: Parts, wanted: number) {
    if (!liquid) return;
    const slope = Math.abs(wanted) < 0.004 ? 0 : clamp(wanted, -0.2, 0.2);
    if (slope === this.#slope) return;
    this.#slope = slope;
    const { x, y, width, height } = LIQUID_AT;
    const { context } = wet;
    const row = liquid.naturalHeight / (SLOPES.length - 1);
    const drawSlope = (index: number, alpha: number) => {
      context.globalAlpha = alpha;
      if (index === LEVEL) {
        context.drawImage(glass, x, y, width, height, x, y, width, height);
        return;
      }
      const from = (index < LEVEL ? index : index - 1) * row;
      context.drawImage(liquid, 0, from, liquid.naturalWidth, row, x, y, width, height);
    };
    const upper = Math.max(
      1,
      SLOPES.findIndex((value) => value >= slope),
    );
    const low = SLOPES[upper - 1]!;
    const share = (slope - low) / (SLOPES[upper]! - low);
    context.clearRect(x, y, width, height);
    drawSlope(share < 0.5 ? upper - 1 : upper, 1);
    drawSlope(share < 0.5 ? upper : upper - 1, share < 0.5 ? share : 1 - share);
    context.globalAlpha = 1;
  }
}

function frameBox({ x, ground, scale }: Place) {
  const width = FRAME.width * scale;
  return { x: x - width / 2, y: ground - GROUND * scale, width, height: FRAME.height * scale };
}

/** The dark spot where a bottle stands, and the coloured light that falls through it onto the table. */
function drawShadow(colour: string) {
  const { canvas, context } = createCanvas(520, 156);
  const spot = (stretch: number, stops: [at: number, colour: string][]) => {
    context.save();
    context.translate(canvas.width / 2, canvas.height * 0.44);
    context.scale(stretch, 0.3);
    const gradient = context.createRadialGradient(0, 0, 0, 0, 0, 200);
    for (const [at, shade] of stops) gradient.addColorStop(at, shade);
    context.fillStyle = gradient;
    context.fillRect(-260, -260, 520, 520);
    context.restore();
  };
  spot(1.24, [
    [0, `${colour}8c`],
    [0.45, `${colour}47`],
    [1, `${colour}00`],
  ]);
  spot(0.72, [
    [0, 'rgb(70 42 26 / 0.5)'],
    [0.62, 'rgb(70 42 26 / 0.34)'],
    [0.8, 'rgb(70 42 26 / 0.1)'],
    [1, 'rgb(70 42 26 / 0)'],
  ]);
  return canvas;
}
