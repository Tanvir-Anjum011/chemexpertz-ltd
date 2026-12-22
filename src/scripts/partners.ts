/**
 * Partner logos. A row rests long enough to read its logos, then glides on by one card; the two rows
 * take turns and move in opposite directions. Each list is doubled (the copy is hidden from screen
 * readers), so the loop has no visible end. With reduced motion the rows stand still and can be
 * scrolled by hand.
 */
import { find, findAll } from './dom';
import { canMove, onMotionChange, prefersReducedMotion, watchVisibility } from './motion';

const TURN_MS = 1900; // one row moves every turn, so each row rests for almost two turns
const GLIDE = 'transform 1.1s cubic-bezier(0.65, 0, 0.15, 1)';

class PartnerRow {
  readonly #element: HTMLElement;
  readonly #track: HTMLElement;
  readonly #count: number;
  /** 1 moves the logos to the left, -1 to the right. */
  readonly #direction: 1 | -1;
  /** The card in the middle of the screen, counted over both copies. */
  #position = 0;
  #first = 0;
  #step = 0;

  constructor(element: HTMLElement) {
    this.#element = element;
    this.#track = find('.partner-track', element);
    this.#count = this.#track.children.length;
    this.#direction = element.dataset.reverse === undefined ? 1 : -1;
  }

  build() {
    while (this.#track.children.length > this.#count) this.#track.lastElementChild?.remove();
    const still = prefersReducedMotion();
    this.#element.classList.toggle('is-rolling', !still);
    if (still) {
      this.#track.style.transform = '';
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

  measure() {
    if (prefersReducedMotion()) return;
    const [one, two] = this.#track.children as unknown as [HTMLElement, HTMLElement];
    this.#step = two.offsetLeft - one.offsetLeft;
    // Enough cards to the left of the middle to fill the screen.
    this.#first = Math.ceil(this.#element.clientWidth / 2 / this.#step) + 1;
    this.#position = Math.max(this.#position, this.#first);
    this.#place(false);
  }

  /** Glides on by one card; `forward` false goes back. */
  glide(forward = true) {
    if (prefersReducedMotion()) return;
    const move = forward ? this.#direction : -this.#direction;
    // Both copies look the same: jump to the other one before running out of cards.
    if (move === 1 && this.#position >= this.#first + this.#count) this.#jump(-this.#count);
    if (move === -1 && this.#position <= this.#first) this.#jump(this.#count);
    this.#position += move;
    this.#place(true);
  }

  #jump(cards: number) {
    this.#position += cards;
    this.#place(false);
    void this.#track.offsetWidth; // apply the jump before the next glide starts
  }

  #place(animate: boolean) {
    // The rows are shifted by half a card, like bricks.
    const middle = this.#element.clientWidth / 2 - this.#step / 2;
    const shift = this.#direction === 1 ? 0 : this.#step / 2;
    this.#track.style.transition = animate ? GLIDE : 'none';
    this.#track.style.transform = `translate3d(${middle + shift - this.#position * this.#step}px,0,0)`;
    [...this.#track.children].forEach((card, index) =>
      card.classList.toggle('is-lit', index === this.#position),
    );
  }
}

const container = find('.partner-rows');
const rows = findAll('.partner-row', container).map((element) => new PartnerRow(element));

let visible = false;
let hovered = false;
let turn = 0;
let timer = 0;

function schedule() {
  clearInterval(timer);
  if (!visible || hovered || !canMove()) return;
  timer = window.setInterval(() => rows[turn++ % rows.length]?.glide(), TURN_MS);
}

const build = () => {
  rows.forEach((row) => row.build());
  schedule();
};

for (const [id, forward] of [
  ['#partners-previous', false],
  ['#partners-next', true],
] as const) {
  find(id).addEventListener('click', () => {
    rows.forEach((row) => row.glide(forward));
    schedule();
  });
}
container.addEventListener('pointerenter', (event) => {
  hovered = event.pointerType === 'mouse';
  schedule();
});
container.addEventListener('pointerleave', () => {
  hovered = false;
  schedule();
});

build();
new ResizeObserver(() => rows.forEach((row) => row.measure())).observe(container);
watchVisibility(container, (isVisible) => {
  visible = isVisible;
  schedule();
});
onMotionChange(schedule);
matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', build);

// Logos beyond the edge of the screen never count as "near", so load them all when the rows are close.
new IntersectionObserver(
  (entries, observer) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    for (const image of findAll<HTMLImageElement>('img', container)) image.loading = 'eager';
    observer.disconnect();
  },
  { rootMargin: '700px' },
).observe(container);
