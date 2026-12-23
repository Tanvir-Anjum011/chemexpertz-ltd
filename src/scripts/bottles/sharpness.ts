/**
 * How sharp a moving picture is drawn. A slow computer gets fewer pixels instead of a jerky picture. Where
 * fewer pixels do not help, for example on a phone that saves power, the picture stays as sharp as it was.
 */
const PICTURES = 50; // how many pictures are measured before each decision
const SLOW = 27; // milliseconds between two pictures: fewer than 37 pictures a second
const STEP = 0.75;
const LEAST = 0.5;

export class Sharpness {
  #share = 1;
  #total = 0;
  #pictures = 0;
  #before: number | undefined; // the average before the last step down
  #settled = false;

  /** The part of the full sharpness to draw with. */
  get share() {
    return this.#share;
  }

  /** Call this for every picture, with the time since the last one. True: draw with the new share from now on. */
  measure(milliseconds: number) {
    if (this.#settled || milliseconds > 500) return false;
    this.#total += milliseconds;
    this.#pictures += 1;
    if (this.#pictures < PICTURES) return false;
    const average = this.#total / this.#pictures;
    this.#total = 0;
    this.#pictures = 0;

    if (this.#before !== undefined && average > this.#before * 0.92) {
      this.#share /= STEP;
      this.#settled = true;
      return true;
    }
    this.#before = undefined;
    if (average < SLOW || this.#share * STEP < LEAST) return false;
    this.#before = average;
    this.#share *= STEP;
    return true;
  }
}
