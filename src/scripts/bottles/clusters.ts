/**
 * The film of soft clusters that rise from an open bottle. Each frame holds the picture on the left and, at
 * half the size, a map on the right that marks which spheres take the colour of the bottle.
 */
import { createCanvas } from './pictures';

const PICTURE = { width: 608, height: 944 };
const MAP = { x: 608, y: 0, width: 304, height: 472 };
/** Where the mouth of the bottle is in the picture, and how large a centimetre is. */
const MOUTH = { x: 304, y: 899 };
const PIXELS_PER_CM = 167.5;

export class Clusters {
  readonly #url: string;
  #film: HTMLVideoElement | undefined;
  #picture = createCanvas(PICTURE.width, PICTURE.height);
  #tint = createCanvas(MAP.width, MAP.height);
  #shownAt = -1;
  #shownColour = '';

  constructor(url: string) {
    this.#url = url;
  }

  load() {
    if (this.#film) return;
    const film = document.createElement('video');
    film.muted = true;
    film.loop = true;
    film.playsInline = true;
    film.preload = 'auto';
    film.src = this.#url;
    this.#film = film;
  }

  /** The film may be refused, for example to save power. The bottle then simply opens without clusters. */
  play() {
    if (this.#film?.paused) this.#film.play().catch(() => undefined);
  }

  pause() {
    this.#film?.pause();
  }

  restart() {
    if (this.#film) this.#film.currentTime = 0;
  }

  /**
   * `centimetre` is the size of a centimetre on the canvas. The film is laid over like ink on paper. Nothing
   * is drawn above the line `clearAbove`, for example where a title stands.
   */
  draw(
    context: CanvasRenderingContext2D,
    x: number,
    mouth: number,
    centimetre: number,
    alpha: number,
    colour: string,
    clearAbove = 0,
  ) {
    const film = this.#film;
    if (!film || film.readyState < 2 || alpha <= 0) return;
    const scale = centimetre / PIXELS_PER_CM;
    const left = x - MOUTH.x * scale;
    const top = mouth - MOUTH.y * scale;
    if (film.currentTime !== this.#shownAt || colour !== this.#shownColour) {
      this.#shownAt = film.currentTime;
      this.#shownColour = colour;
      this.#develop(film, colour, (clearAbove - top) / scale);
    }
    context.save();
    context.globalAlpha = alpha;
    context.globalCompositeOperation = 'multiply';
    for (const { canvas } of [this.#picture, this.#tint]) {
      context.drawImage(canvas, left, top, PICTURE.width * scale, PICTURE.height * scale);
    }
    context.restore();
  }

  /** `clear` is the line above which nothing is drawn, in pixels of the picture. */
  #develop(film: HTMLVideoElement, colour: string, clear: number) {
    const { width, height } = PICTURE;
    const picture = this.#picture.context;
    picture.drawImage(film, 0, 0, width, height, 0, 0, width, height);
    fadeOut(picture, width, clear, 110);

    // Turns the map into colour: marked spheres get it, everything else becomes white.
    const tint = this.#tint.context;
    tint.globalCompositeOperation = 'source-over';
    tint.drawImage(film, MAP.x, MAP.y, MAP.width, MAP.height, 0, 0, MAP.width, MAP.height);
    tint.globalCompositeOperation = 'multiply';
    tint.fillStyle = opposite(colour);
    tint.fillRect(0, 0, MAP.width, MAP.height);
    tint.globalCompositeOperation = 'difference';
    tint.fillStyle = '#fff';
    tint.fillRect(0, 0, MAP.width, MAP.height);
    tint.globalCompositeOperation = 'source-over';
    fadeOut(tint, MAP.width, clear / 2, 55);
  }
}

/** White does nothing when laid over, so whatever turns white disappears: here everything above a line. */
function fadeOut(context: CanvasRenderingContext2D, width: number, line: number, soft: number) {
  const end = Math.max(line, 0) + soft;
  const fade = context.createLinearGradient(0, end - soft, 0, end);
  fade.addColorStop(0, '#fff');
  fade.addColorStop(1, 'rgb(255 255 255 / 0)');
  context.fillStyle = fade;
  context.fillRect(0, 0, width, end);
}

function opposite(colour: string) {
  const parts = [1, 3, 5].map((at) => 255 - parseInt(colour.slice(at, at + 2), 16));
  return `rgb(${parts.join(' ')})`;
}
