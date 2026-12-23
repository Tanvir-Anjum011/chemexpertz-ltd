/**
 * Partner logos: two rows that roll by themselves, in opposite directions, from the moment they can be
 * seen. Pointing at a logo slows them down for reading; only the pause button stops them. The arrows glide
 * on by one card. Each list is doubled (the copy is hidden from screen readers), so the loop has no visible
 * end. With reduced motion the rows stand still and can be scrolled by hand.
 */
import { find, findAll } from './dom';
import { canMove, onMotionChange, prefersReducedMotion, watchVisibility } from './motion';

const SPEED = 44; // pixels per second
const READING_PACE = 0.3; // share of the speed while a logo is pointed at
const EASING = 3.5; // how quickly the rows speed up, slow down and answer the arrows
const NAME_CHECK_MS = 250; // how often to look which logo is in the middle
const FIRST_ROUND = 100; // starting in a later round leaves room to go back

/**
 * The rolling itself is one endless browser animation, which the graphics chip draws. This class only
 * changes its pace, moves it on when an arrow is pressed, and lights up the card in the middle.
 */
class PartnerRow {
  readonly #element: HTMLElement;
  readonly #track: HTMLElement;
  readonly #count: number;
  /** 1 rolls to the left, -1 to the right. */
  readonly #direction: 1 | -1;
  #roll: Animation | undefined;
  #roundMs = 0;
  #step = 0;
  /** What is left of a glide started with an arrow, in pixels along the rolling direction. */
  #glide = 0;
  #lit: Element | undefined;

  constructor(element: HTMLElement) {
    this.#element = element;
    this.#track = find('.partner-track', element);
    this.#count = this.#track.children.length;
    this.#direction = element.dataset.reverse === undefined ? 1 : -1;
  }

  build() {
    while (this.#track.children.length > this.#count) this.#track.lastElementChild?.remove();
    this.#roll?.cancel();
    this.#roll = undefined;
    const still = prefersReducedMotion();
    this.#element.classList.toggle('is-rolling', !still);
    if (still) {
      this.#element.tabIndex = 0;
      this.#element.setAttribute('role', 'region');
      this.#element.setAttribute(
        'aria-label',
        `Partner logos, row ${this.#direction === 1 ? 1 : 2}`,
      );
      return;
    }
    for (const name of ['tabindex', 'role', 'aria-label']) this.#element.removeAttribute(name);
    this.#element.scrollLeft = 0;
    for (const card of [...this.#track.children]) {
      const copy = card.cloneNode(true) as HTMLElement;
      copy.setAttribute('aria-hidden', 'true');
      find<HTMLImageElement>('img', copy).alt = '';
      this.#track.append(copy);
    }
    this.measure();
  }

  /** (Re)starts the animation for the current size of the cards, with the same logos in view. */
  measure() {
    if (prefersReducedMotion()) return;
    const [one, two] = this.#track.children as unknown as [HTMLElement, HTMLElement];
    const step = two.offsetLeft - one.offsetLeft;
    // Safari may run this before the styles have arrived. The cards have no size then; it is called again later.
    if (step <= 0 || (step === this.#step && this.#roll)) return;
    // The second row starts half a card later, like bricks.
    const rounds = this.#roll
      ? this.#time / this.#roundMs
      : FIRST_ROUND + (this.#direction === 1 ? 0 : 0.5 / this.#count);
    const length = step * this.#count;
    this.#step = step;
    this.#roundMs = (length / SPEED) * 1000;
    const path = ['translate3d(0, 0, 0)', `translate3d(${-length}px, 0, 0)`];
    if (this.#direction === -1) path.reverse();
    this.#roll?.cancel();
    this.#roll = this.#track.animate(
      { transform: path },
      { duration: this.#roundMs, iterations: Infinity },
    );
    this.#roll.pause();
    this.#roll.currentTime = rounds * this.#roundMs;
    this.lightMiddle();
  }

  get #time() {
    return Number(this.#roll?.currentTime ?? 0);
  }

  /** A share of the full speed. */
  setPace(pace: number) {
    if (!this.#roll) return;
    if (pace === 0) {
      if (this.#roll.playState !== 'paused') this.#roll.pause();
      return;
    }
    this.#roll.updatePlaybackRate(pace);
    if (this.#roll.playState !== 'running') this.#roll.play();
  }

  /** Glides on by one card; `forward` false goes back. */
  glide(forward: boolean) {
    this.#glide += forward ? this.#step : -this.#step;
  }

  /** Moves a running glide on. Returns whether it is still under way. */
  continueGlide(seconds: number) {
    if (!this.#roll || this.#glide === 0) return false;
    const last = Math.abs(this.#glide) < 0.5;
    const moved = last ? this.#glide : this.#glide * Math.min(1, seconds * EASING);
    this.#glide -= moved;
    this.#roll.currentTime = this.#time + (moved / SPEED) * 1000;
    this.lightMiddle();
    return !last;
  }

  /** The card in the middle of the screen lights up and shows its name. */
  lightMiddle() {
    if (!this.#step) return;
    const round = (this.#time / this.#roundMs) % 1;
    const rolled = (this.#direction === 1 ? round : 1 - round) * this.#step * this.#count;
    const middle = Math.floor((rolled + this.#element.clientWidth / 2) / this.#step);
    const card = this.#track.children[middle];
    if (card === this.#lit) return;
    this.#lit?.classList.remove('is-lit');
    card?.classList.add('is-lit');
    this.#lit = card;
  }
}

const container = find('.partner-rows');
const rows = findAll('.partner-row', container).map((element) => new PartnerRow(element));

let near = false;
let pointed = false;
let pace = 0; // eases between 0 (still) and 1 (full speed)
let frame = 0;
let lastTime = 0;
let nameTimer = 0;

/** Runs only while the pace changes or an arrow was pressed. */
function step(now: number) {
  const seconds = Math.min((now - lastTime) / 1000, 0.1);
  lastTime = now;
  const goal = near && canMove() ? (pointed ? READING_PACE : 1) : 0;
  pace += (goal - pace) * Math.min(1, seconds * EASING);
  const arrived = Math.abs(goal - pace) < 0.01;
  if (arrived) pace = goal;
  let gliding = false;
  for (const row of rows) {
    row.setPace(pace);
    gliding = row.continueGlide(seconds) || gliding;
  }
  frame = arrived && !gliding ? 0 : requestAnimationFrame(step);
}

/** Call this after anything that may change how the rows move. */
function update() {
  if (prefersReducedMotion()) return;
  clearInterval(nameTimer);
  if (near && canMove()) {
    nameTimer = window.setInterval(() => rows.forEach((row) => row.lightMiddle()), NAME_CHECK_MS);
  }
  if (frame) return;
  lastTime = performance.now();
  frame = requestAnimationFrame(step);
}

for (const [id, forward] of [
  ['#partners-previous', false],
  ['#partners-next', true],
] as const) {
  find(id).addEventListener('click', () => {
    rows.forEach((row) => row.glide(forward));
    update();
  });
}

// Only a mouse that really moves counts. When the page scrolls under a resting mouse, the logos roll on.
let mouse = { x: 0, y: 0 };
const setPointed = (next: boolean) => {
  if (next === pointed) return;
  pointed = next;
  update();
};
container.addEventListener('pointerenter', ({ clientX, clientY }) => {
  mouse = { x: clientX, y: clientY };
});
container.addEventListener('pointermove', ({ pointerType, clientX, clientY }) => {
  if (pointerType === 'mouse' && (clientX !== mouse.x || clientY !== mouse.y)) setPointed(true);
});
container.addEventListener('pointerleave', () => setPointed(false));

const build = () => {
  rows.forEach((row) => row.build());
  update();
};
build();
new ResizeObserver(() => {
  rows.forEach((row) => row.measure());
  update();
}).observe(container);
matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', build);
onMotionChange(update);
// They already roll when they come into view.
watchVisibility(
  container,
  (isNear) => {
    near = isNear;
    update();
  },
  { rootMargin: '300px' },
);

// Logos beyond the edge of the screen never count as "near", so load them all when the rows are close.
new IntersectionObserver(
  (entries, observer) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    for (const image of findAll<HTMLImageElement>('img', container)) image.loading = 'eager';
    observer.disconnect();
  },
  { rootMargin: '700px' },
).observe(container);
