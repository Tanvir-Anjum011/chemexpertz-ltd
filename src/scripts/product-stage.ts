/**
 * The product picture. A mouse makes it lean and opens the vial (the styles do the drawing, this file only
 * says where the pointer is). On touch screens a tap opens and closes it. On arrival it opens once by
 * itself, to show that it can.
 */
import { find } from './dom';
import { canMove, onMotionChange, prefersReducedMotion } from './motion';

const HELLO_AFTER_MS = 700;
const HELLO_FOR_MS = 2800;
const EASING = 0.09;

const stage = find('#product-stage');
const now = { x: 0, y: 0 };
const goal = { x: 0, y: 0 };
let frame = 0;
let hovered = false;

function step() {
  now.x += (goal.x - now.x) * EASING;
  now.y += (goal.y - now.y) * EASING;
  const arrived = Math.abs(goal.x - now.x) + Math.abs(goal.y - now.y) < 0.002;
  if (arrived) Object.assign(now, goal);
  // From -1 (left, top) to 1 (right, bottom).
  stage.style.setProperty('--px', now.x.toFixed(3));
  stage.style.setProperty('--py', now.y.toFixed(3));
  frame = arrived ? 0 : requestAnimationFrame(step);
}

function lean(x: number, y: number) {
  goal.x = x;
  goal.y = y;
  if (!frame && !prefersReducedMotion()) frame = requestAnimationFrame(step);
}

const setLive = (live: boolean) => stage.classList.toggle('is-live', live);

stage.addEventListener('pointerenter', (event) => {
  if (event.pointerType !== 'mouse') return;
  hovered = true;
  setLive(true);
});
stage.addEventListener('pointermove', (event) => {
  if (event.pointerType !== 'mouse') return;
  const box = stage.getBoundingClientRect();
  lean(
    ((event.clientX - box.left) / box.width - 0.5) * 2,
    ((event.clientY - box.top) / box.height - 0.5) * 2,
  );
});
stage.addEventListener('pointerleave', (event) => {
  if (event.pointerType !== 'mouse') return;
  hovered = false;
  setLive(false);
  lean(0, 0);
});
stage.addEventListener('click', (event) => {
  const onControl = (event.target as Element).closest('button');
  if (hovered || onControl) return;
  stage.classList.toggle('is-live');
});

const updateRunning = () => stage.classList.toggle('is-running', canMove());
updateRunning();
onMotionChange(updateRunning);

if (canMove()) {
  setTimeout(() => {
    setLive(true);
    setTimeout(() => {
      if (!hovered) setLive(false);
    }, HELLO_FOR_MS);
  }, HELLO_AFTER_MS);
}
