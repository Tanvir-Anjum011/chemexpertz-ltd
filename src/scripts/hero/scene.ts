/**
 * The hero scene, one canvas told like a short film for each featured product (16 seconds):
 *   0 to 1.6    a row of vials; the next one slides to the middle
 *   1.6 to 3.4  the camera moves in on it
 *   4 to 13     the cap lifts; clusters rise and drift past a turning molecule
 *   13.6 to 16  the camera pulls back to the row
 */
import { find } from '../dom';
import { canMove, onMotionChange, prefersReducedMotion, watchVisibility } from '../motion';
import { drawDust, drawFog } from './atmosphere';
import { Clusters } from './clusters';
import { readPalette } from './colour';
import {
  blendVials,
  mainVial,
  moleculePlace,
  rowVial,
  vialShape,
  type Box,
  type VialShape,
} from './geometry';
import { ease } from './maths';
import { drawMolecule } from './molecule';
import { createSpheres } from './spheres';
import { drawVial, type SceneProduct } from './vial';

export const SECONDS_PER_PRODUCT = 16;
const STILL_MOMENT = 7.4; // the frame shown with reduced motion: vial open, clusters in the air
const NO_SWEEP = 99;

interface SceneEvents {
  /** Every drawn frame: which product, and how far through its turn (0 to 1). */
  onProgress: (index: number, progress: number) => void;
  /** True while the row of vials is shown instead of the close-up. */
  onFar: (far: boolean) => void;
  /** After a change of size. */
  onLayout: (scene: Box, vial: VialShape) => void;
}

export function startScene(hero: HTMLElement, products: SceneProduct[], events: SceneEvents) {
  const canvas = find<HTMLCanvasElement>('.hero-canvas', hero);
  const frameElement = find('.hero-scene', hero);
  const maybeContext = canvas.getContext('2d');
  if (!maybeContext || products.length === 0) return undefined;
  const context = maybeContext;

  const palette = readPalette();
  const spheres = createSpheres(palette);
  const clusters = new Clusters();
  const pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };

  let width = 0;
  let height = 0;
  let scene: Box = { x: 0, y: 0, width: 1, height: 1 };
  let time = 0;
  let lastTime = 0;
  let frame = 0;
  let visible = true;

  function currentMoment() {
    const seconds = time % SECONDS_PER_PRODUCT;
    const index = Math.floor(time / SECONDS_PER_PRODUCT) % products.length;
    return {
      seconds,
      index,
      open: ease((seconds - 4) / 0.9) * (1 - ease((seconds - 12.4) / 0.9)),
      closeUp: ease((seconds - 1.6) / 1.8) * (1 - ease((seconds - 13.6) / 2.2)),
      rowCentre: index - 1 + ease(seconds / 1.3),
    };
  }
  type Moment = ReturnType<typeof currentMoment>;

  const vialInFocus = () => mainVial(scene, time, pointer.x, pointer.y);

  /** The other vials: as the camera moves in they slide outward, grow a little and fade. */
  function drawRow({ index, closeUp, rowCentre }: Moment) {
    const middle = scene.x + scene.width * 0.5;
    for (let slot = -products.length; slot <= products.length * 2; slot++) {
      if (slot === index && closeUp > 0) continue;
      const shape = rowVial(scene, slot, rowCentre);
      const away = shape.centreX - middle;
      const alpha = (1 - closeUp) * (slot === Math.round(rowCentre) ? 1 : 0.82);
      if (alpha < 0.02 || Math.abs(away) > scene.width * 0.62) continue;
      const moved = vialShape(
        middle + away * (1 + closeUp * 2.4),
        shape.bottom + closeUp * shape.height * 0.2,
        shape.height * (1 + closeUp * 0.5),
      );
      const product = products[((slot % products.length) + products.length) % products.length]!;
      context.save();
      context.globalAlpha = alpha;
      drawVial(context, moved, product, { open: 0, seconds: NO_SWEEP, time }, palette, spheres);
      context.restore();
    }
  }

  function draw(seconds: number) {
    const moment = currentMoment();
    context.clearRect(0, 0, width, height);
    drawDust(context, width, height, time, seconds, palette);
    drawMolecule(
      context,
      moleculePlace(scene, pointer.x, pointer.y),
      {
        time,
        pointerX: pointer.x,
        pointerY: pointer.y,
        alpha: ease((moment.closeUp - 0.5) / 0.5),
      },
      spheres,
      palette,
    );
    if (moment.closeUp < 0.995) drawRow(moment);
    if (moment.closeUp > 0) {
      const start = rowVial(scene, moment.index, moment.rowCentre);
      const shape = blendVials(start, vialInFocus(), moment.closeUp);
      const state = { open: moment.open, seconds: moment.seconds, time };
      drawVial(context, shape, products[moment.index]!, state, palette, spheres);
    }
    clusters.draw(context, spheres, palette);
    drawFog(context, width, height, time, palette);
    events.onProgress(moment.index, moment.seconds / SECONDS_PER_PRODUCT);
    events.onFar(moment.closeUp < 0.9);
  }

  function advance(seconds: number) {
    time += seconds;
    pointer.x += (pointer.targetX - pointer.x) * 0.04;
    pointer.y += (pointer.targetY - pointer.y) * 0.04;
    const moment = time % SECONDS_PER_PRODUCT;
    clusters.update(seconds, vialInFocus(), moment > 4.7 && moment < 11.6);
  }

  function step(now: number) {
    const seconds = lastTime ? Math.min(0.05, (now - lastTime) / 1000) : 0;
    lastTime = now;
    advance(seconds);
    draw(seconds);
    frame = requestAnimationFrame(step);
  }

  function update() {
    const shouldRun = visible && canMove();
    if (shouldRun && !frame) {
      lastTime = 0;
      frame = requestAnimationFrame(step);
    } else if (!shouldRun && frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  }

  function measure() {
    const outer = hero.getBoundingClientRect();
    const inner = frameElement.getBoundingClientRect();
    width = outer.width;
    height = outer.height;
    scene = {
      x: inner.left - outer.left,
      y: inner.top - outer.top,
      width: inner.width,
      height: inner.height,
    };
  }

  function resize() {
    measure();
    const density = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
    context.setTransform(density, 0, 0, density, 0, 0);
    events.onLayout(scene, vialInFocus());
    draw(0);
  }

  /** Plays the scene forward without drawing, up to a chosen moment. */
  function skipTo(moment: number) {
    while (time < moment) advance(1 / 30);
  }

  measure();
  skipTo(prefersReducedMotion() ? STILL_MOMENT : 0.2);
  new ResizeObserver(resize).observe(hero);
  watchVisibility(hero, (isVisible) => {
    visible = isVisible;
    update();
  });
  onMotionChange(() => {
    update();
    if (!frame) draw(0);
  });
  hero.addEventListener('pointermove', (event) => {
    const box = hero.getBoundingClientRect();
    pointer.targetX = ((event.clientX - box.left) / box.width - 0.5) * 2;
    pointer.targetY = ((event.clientY - box.top) / box.height - 0.5) * 2;
  });
  hero.addEventListener('pointerleave', () => {
    pointer.targetX = 0;
    pointer.targetY = 0;
  });
  void document.fonts.ready.then(() => {
    if (!frame && width) draw(0);
  });
  update();

  return {
    /** Jumps to a product's turn. */
    show(index: number) {
      const start = index * SECONDS_PER_PRODUCT;
      clusters.clear();
      time = start;
      // Standing still, show the opened vial straight away.
      if (canMove()) time += 0.05;
      else skipTo(start + STILL_MOMENT);
      if (!frame) draw(0);
    },
  };
}
