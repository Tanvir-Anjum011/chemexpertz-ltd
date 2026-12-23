/**
 * The product picture. A mouse makes it lean and opens the bottle; on touch screens a tap opens and closes
 * it. On arrival it opens once by itself, to show that it can. Pointing at a fact beside it shows what the
 * fact is about: the samples open the bottle, the monograph frames the label, the origin stirs the contents.
 */
import { Bottle, GROUND, MOUTH, type BottleData, type Place } from './bottles/bottle';
import { Clusters } from './bottles/clusters';
import { clamp, ease } from './bottles/maths';
import { find, findAll } from './dom';
import { canMove, onMotionChange, prefersReducedMotion } from './motion';

const HELLO_AFTER_MS = 1100;
const HELLO_FOR_MS = 4200;

const stage = find('#product-stage');
let live = false;
let hovered = false;

/* ---------- opening and closing ---------- */

const setLive = (next: boolean) => {
  live = next;
  stage.classList.toggle('is-live', next);
  wake();
};
stage.addEventListener('pointerenter', (event) => {
  if (event.pointerType !== 'mouse') return;
  hovered = true;
  setLive(true);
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
  setLive(!live);
});

/* ---------- leaning towards the pointer ---------- */

const now = { x: 0, y: 0 };
const goal = { x: 0, y: 0 };
let push = 0;
let lastX = 0;

function lean(x: number, y: number) {
  goal.x = x;
  goal.y = y;
  if (!prefersReducedMotion()) wake();
}
stage.addEventListener('pointermove', (event) => {
  if (event.pointerType !== 'mouse') return;
  const box = stage.getBoundingClientRect();
  push = clamp(push + (event.clientX - lastX) * 0.06, -7, 7);
  lastX = event.clientX;
  lean(
    ((event.clientX - box.left) / box.width - 0.5) * 2,
    ((event.clientY - box.top) / box.height - 0.5) * 2,
  );
});

/* ---------- the bottle ---------- */

type Draw = (seconds: number) => boolean;

/** Prepares the bottle and returns a function that draws it; the function tells whether more will follow. */
async function startBottle(): Promise<Draw> {
  const { bottle: data, clusters: film } = JSON.parse(stage.dataset.scene ?? '{}') as {
    bottle: BottleData;
    clusters: string;
  };
  const object = find('.stage-object', stage);
  const front = find<HTMLCanvasElement>('.stage-canvas', stage);
  const back = find<HTMLCanvasElement>('.stage-clusters', stage);
  const frontContext = front.getContext('2d');
  const backContext = back.getContext('2d', { alpha: false });
  if (!frontContext || !backContext) return () => false;
  const bottle = new Bottle(data);
  const clusters = new Clusters(film);
  let place: Place = { x: 0, ground: 0, scale: 1 };
  let width = 0;
  let height = 0;
  let open = 0;
  let rise = 0;
  let slope = 0;
  let swing = 0;

  function measure() {
    const outer = stage.getBoundingClientRect();
    width = outer.width;
    height = outer.height;
    const density = Math.min(devicePixelRatio || 1, 2);
    for (const [canvas, context] of [
      [front, frontContext!],
      [back, backContext!],
    ] as const) {
      canvas.width = Math.round(width * density);
      canvas.height = Math.round(height * density);
      context.setTransform(density, 0, 0, density, 0, 0);
      context.imageSmoothingQuality = 'high';
    }
    // The box in the page says where the bottle stands; its frame is 1360 pixels high.
    const scale = object.offsetHeight / 1360;
    place = {
      scale,
      x: object.offsetLeft,
      ground: object.offsetTop + GROUND * scale,
    };
    draw(0);
  }

  function draw(seconds: number) {
    open = clamp(open + (live ? seconds : -seconds) / 0.95);
    const film = live && open > 0.45 && canMove();
    rise = clamp(rise + (film ? seconds : -seconds) / 0.7);
    if (rise > 0) clusters.play();
    else clusters.pause();
    swing += (-slope * 92 - swing * 2.4 + push * 1.4) * seconds;
    slope = clamp(slope + swing * seconds, -0.2, 0.2);
    push *= Math.max(0, 1 - seconds * 6);

    const at: Place = { ...place, x: place.x + now.x * 9, ground: place.ground + now.y * 3 };
    backContext!.fillStyle = '#fff';
    backContext!.fillRect(0, 0, width, height);
    clusters.draw(
      backContext!,
      at.x + now.x * 5,
      at.ground - (GROUND - MOUTH) * at.scale,
      261 * at.scale,
      ease(rise),
      data.colour,
    );
    frontContext!.clearRect(0, 0, width, height);
    bottle.drawShadow(frontContext!, at, 1);
    bottle.drawBehind(frontContext!, at, open);
    bottle.drawFront(frontContext!, at, open, slope);
    const settled = live ? open === 1 && !canMove() : open === 0 && rise === 0;
    return !settled || Math.abs(slope) > 0.003 || Math.abs(swing) > 0.02;
  }

  await Promise.all([
    document.fonts.load('600 40px "Inter Tight Variable"'),
    document.fonts.load('500 20px "DM Mono"'),
  ]).catch(() => undefined);
  await Promise.all([bottle.loadSmall(), bottle.loadParts()]);
  if (!bottle.canOpen) throw new Error('The parts of the bottle could not be loaded');
  clusters.load();
  measure();
  stage.classList.add('is-drawn');
  new ResizeObserver(measure).observe(stage);

  for (const fact of findAll('[data-fact]')) {
    fact.addEventListener('pointerenter', (event) => {
      if (event.pointerType !== 'mouse') return;
      if (fact.dataset.fact === 'samples') setLive(true);
      if (fact.dataset.fact === 'monograph') stage.classList.add('is-framed');
      if (fact.dataset.fact === 'origin' && !prefersReducedMotion()) {
        push = 14;
        wake();
      }
    });
    fact.addEventListener('pointerleave', () => {
      stage.classList.remove('is-framed');
      if (fact.dataset.fact === 'samples' && !hovered) setLive(false);
    });
  }
  return draw;
}

/* ---------- one loop for both, only while something moves ---------- */

let drawBottle: Draw | undefined;
let frame = 0;
let lastTime = 0;

function step(time: number) {
  const seconds = lastTime ? Math.min(0.05, (time - lastTime) / 1000) : 0;
  lastTime = time;
  const share = Math.min(1, seconds * 5.5);
  now.x += (goal.x - now.x) * share;
  now.y += (goal.y - now.y) * share;
  const arrived = Math.abs(goal.x - now.x) + Math.abs(goal.y - now.y) < 0.002;
  if (arrived) Object.assign(now, goal);
  // From -1 (left, top) to 1 (right, bottom).
  stage.style.setProperty('--px', now.x.toFixed(3));
  stage.style.setProperty('--py', now.y.toFixed(3));
  const drawing = drawBottle?.(prefersReducedMotion() ? 1 : seconds) ?? false;
  const more = !arrived || (drawing && !prefersReducedMotion());
  frame = more ? requestAnimationFrame(step) : 0;
  if (!frame) lastTime = 0;
}
function wake() {
  if (!frame) frame = requestAnimationFrame(step);
}

const updateRunning = () => {
  stage.classList.toggle('is-running', canMove());
  wake();
};
updateRunning();
onMotionChange(updateRunning);

function sayHello() {
  if (!canMove()) return;
  setTimeout(() => {
    if (!hovered) setLive(true);
    setTimeout(() => {
      if (!hovered) setLive(false);
    }, HELLO_FOR_MS);
  }, HELLO_AFTER_MS);
}

if (stage.dataset.scene) {
  // If a picture cannot be loaded, the still bottle simply stays.
  startBottle()
    .then((draw) => {
      drawBottle = draw;
      sayHello();
    })
    .catch(() => undefined);
}
