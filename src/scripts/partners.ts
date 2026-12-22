/**
 * Partner logo rows. Each list is doubled (the copy is hidden from screen readers) and glides by
 * exactly one length, so the loop has no visible seam. With reduced motion the rows stand still
 * and can be scrolled by hand.
 */
import { find, findAll } from './dom';
import { canMove, onMotionChange, prefersReducedMotion, watchVisibility } from './motion';

const PIXELS_PER_SECOND = 38;

interface Row {
  element: HTMLElement;
  track: HTMLElement;
  logos: number;
  animation?: Animation | undefined;
}

const container = find('.partner-rows');
const rows: Row[] = findAll('.partner-row', container).map((element) => {
  const track = find('.partner-track', element);
  return { element, track, logos: track.children.length };
});

let visible = false;
let hovered = false;
let speed = 0;
let frame = 0;
let lastTime = 0;

function addCopies(track: HTMLElement) {
  for (const logo of [...track.children]) {
    const copy = logo.cloneNode(true) as HTMLElement;
    copy.setAttribute('aria-hidden', 'true');
    find<HTMLImageElement>('img', copy).alt = '';
    track.append(copy);
  }
}

function build() {
  rows.forEach((row, index) => {
    row.animation?.cancel();
    row.animation = undefined;
    while (row.track.children.length > row.logos) row.track.lastElementChild?.remove();

    if (prefersReducedMotion()) {
      row.element.tabIndex = 0;
      row.element.setAttribute('role', 'region');
      row.element.setAttribute('aria-label', `Partner logos, row ${index + 1}`);
      return;
    }
    for (const name of ['tabindex', 'role', 'aria-label']) row.element.removeAttribute(name);
    row.element.scrollLeft = 0;
    addCopies(row.track);

    const keyframes = [{ transform: 'translate3d(0,0,0)' }, { transform: 'translate3d(-50%,0,0)' }];
    if (row.element.dataset.reverse !== undefined) keyframes.reverse();
    row.animation = row.track.animate(keyframes, {
      duration: (row.track.offsetWidth / 2 / PIXELS_PER_SECOND) * 1000,
      iterations: Infinity,
    });
    row.animation.pause();
  });
}

function applySpeed() {
  for (const { animation } of rows) {
    if (!animation) continue;
    if (speed <= 0) {
      animation.pause();
    } else {
      animation.playbackRate = speed;
      if (animation.playState !== 'running') animation.play();
    }
  }
}

/** Eases the speed towards 1 (gliding) or 0 (standing still), then stops working. */
function step(time: number) {
  const seconds = lastTime ? Math.min(0.05, (time - lastTime) / 1000) : 0;
  lastTime = time;
  const goal = visible && !hovered && canMove() ? 1 : 0;
  speed += (goal - speed) * (1 - Math.exp(-seconds * 5));
  if (Math.abs(goal - speed) < 0.01) speed = goal;
  applySpeed();
  frame = speed === goal ? 0 : requestAnimationFrame(step);
  if (!frame) lastTime = 0;
}

function update() {
  if (document.hidden) {
    speed = 0;
    applySpeed();
  } else if (!frame) {
    frame = requestAnimationFrame(step);
  }
}

function rebuild() {
  build();
  applySpeed();
  update();
}

rebuild();
watchVisibility(container, (isVisible) => {
  visible = isVisible;
  update();
});
container.addEventListener('pointerenter', (event) => {
  hovered = event.pointerType === 'mouse';
  update();
});
container.addEventListener('pointerleave', () => {
  hovered = false;
  update();
});
onMotionChange(update);
matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', rebuild);
matchMedia('(max-width: 640px)').addEventListener('change', rebuild);
