/**
 * The hero: bottles in a row on a white table. In every turn the next bottle slides to the middle, the
 * camera moves in, the closure lifts off, clusters rise, and the camera moves back. The timeline below only
 * sets goals; everything moves towards them like something with weight, so a turn can be cut short at any
 * moment. The liquid swings when the row moves and when the mouse pushes the air.
 */
import { Bottle, GROUND, MOUTH, type BottleData, type Place } from '../bottles/bottle';
import { Clusters } from '../bottles/clusters';
import { clamp, ease, mix, wrap } from '../bottles/maths';
import { createCanvas } from '../bottles/pictures';
import { Sharpness } from '../bottles/sharpness';
import { find } from '../dom';
import { canMove, onMotionChange, prefersReducedMotion, watchVisibility } from '../motion';

/** The goals of a turn, in seconds from its start. */
const TIMES = {
  approach: 2.7,
  open: 4.1,
  rise: 4.7,
  settle: 10.6,
  close: 11,
  leave: 11.9,
  end: 13.6,
};

interface SceneEvents {
  /** While a turn plays: which bottle, and how far through its turn (0 to 1). */
  onProgress: (index: number, progress: number) => void;
  onCloseUp: (close: boolean) => void;
  /** After a change of size: where the bottle in the middle of the row stands. */
  onLayout: (x: number, ground: number, height: number) => void;
}

/** A value that moves to its goal like a weight on a damped spring. */
class Follower {
  value: number;
  speed = 0;
  constructor(
    value: number,
    private readonly stiffness: number,
  ) {
    this.value = value;
  }
  step(goal: number, seconds: number) {
    const pull = (goal - this.value) * this.stiffness ** 2 - 2 * this.stiffness * this.speed;
    this.speed += pull * seconds;
    this.value += this.speed * seconds;
    return pull;
  }
  jump(value: number) {
    this.value = value;
    this.speed = 0;
  }
  isResting(goal: number) {
    return Math.abs(goal - this.value) < 0.002 && Math.abs(this.speed) < 0.004;
  }
}

export function startScene(
  hero: HTMLElement,
  data: BottleData[],
  clustersUrl: string,
  events: SceneEvents,
) {
  const canvas = find<HTMLCanvasElement>('.hero-canvas', hero);
  const stage = find('.hero-stage', hero);
  const maybeContext = canvas.getContext('2d', { alpha: false });
  if (!maybeContext || data.length === 0) return undefined;
  const context = maybeContext;
  const bottles = data.map((bottle) => new Bottle(bottle));
  const clusters = new Clusters(clustersUrl);
  const sharpness = new Sharpness();
  // The room behind the bottles is so soft that a tiny picture, drawn large, is enough.
  const room = createCanvas(1, 1);
  let roomShows: number | undefined;
  const count = bottles.length;

  let width = 0;
  let height = 0;
  let middle = 0;
  let row = { ground: 0, scale: 0, spacing: 0 };
  let near = { ground: 0, scale: 0 };
  let clearAbove = 0; // clusters fade out below this line, so they never disturb the title

  let index = 0; // the bottle whose turn it is
  let slot = 0; // its place in the endless row
  let next: number | undefined; // chosen by the visitor, waiting for the camera to move back
  let seconds = 0;
  let age = 0; // since the bottles arrived
  let ready = false;
  const rowCentre = new Follower(0, 4.4);
  const camera = new Follower(0, 3.1);
  let open = 0;
  let rise = 0;
  let slope = 0;
  let swing = 0;
  const pointer = { x: 0, y: 0, goalX: 0, goalY: 0, push: 0 };

  let frame = 0;
  let lastTime = 0;
  let visible = true;
  let still = false; // nothing changed since the last picture
  let wasClose = false;

  const bottleAt = (place: number) => bottles[wrap(place, count)]!;

  /* ---------- the turn ---------- */

  function begin(chosen: number) {
    let steps = wrap(chosen - index, count);
    if (steps > count / 2) steps -= count;
    slot += steps;
    index = chosen;
    seconds = 0;
    next = undefined;
    clusters.restart();
    void bottleAt(slot).loadParts();
  }

  function goals() {
    const playing = next === undefined && bottleAt(slot).canOpen;
    const during = (start: number, end: number) => playing && seconds > start && seconds < end;
    return {
      close: during(TIMES.approach, TIMES.leave),
      open: during(TIMES.open, TIMES.close),
      rise: during(TIMES.rise, TIMES.settle),
    };
  }

  function advance(time: number) {
    age += time;
    const goal = goals();
    // On a slow connection the row waits until the pictures of the close-up are here. A bottle without
    // them is only shown for a moment longer.
    const bottle = bottleAt(slot);
    const waiting = seconds >= TIMES.approach && !bottle.canOpen;
    if (!waiting || bottle.staysClosed) seconds += time;
    if (seconds > 1.2) {
      clusters.load();
      void bottleAt(slot + 1).loadParts();
    }
    if (next !== undefined && camera.value < 0.03 && open === 0) begin(next);
    else if (seconds > (bottle.staysClosed ? TIMES.open : TIMES.end)) begin(wrap(index + 1, count));

    const push = rowCentre.step(slot, time);
    camera.step(goal.close ? 1 : 0, time);
    open = clamp(open + (goal.open ? time : -time) / 1.05);
    rise = clamp(rise + (goal.rise ? time : -time) / 0.8);
    if (rise > 0) clusters.play();
    else clusters.pause();

    pointer.x += (pointer.goalX - pointer.x) * Math.min(1, time * 3.5);
    pointer.y += (pointer.goalY - pointer.y) * Math.min(1, time * 3.5);
    // The liquid: pulled level by its weight, pushed by the movement of the bottle.
    swing += (-slope * 92 - swing * 2.1 + push * 2.3 + pointer.push * 0.9) * time;
    slope = clamp(slope + swing * time, -0.24, 0.24);
    pointer.push *= Math.max(0, 1 - time * 6);

    still =
      age > 2.4 &&
      open === 0 &&
      rise === 0 &&
      rowCentre.isResting(slot) &&
      camera.isResting(0) &&
      Math.abs(slope) < 0.003 &&
      Math.abs(swing) < 0.02 &&
      Math.abs(pointer.goalX - pointer.x) + Math.abs(pointer.goalY - pointer.y) < 0.004;
    if (goal.close !== wasClose) {
      wasClose = goal.close;
      events.onCloseUp(goal.close);
    }
    events.onProgress(index, seconds / TIMES.end);
  }

  /* ---------- the picture ---------- */

  /** The wall, and the colour that the bottle in the middle throws on it. */
  function drawRoom() {
    if (roomShows !== rowCentre.value) {
      roomShows = rowCentre.value;
      paintRoom();
    }
    context.imageSmoothingQuality = 'low';
    context.drawImage(room.canvas, 0, 0, width, height);
    context.imageSmoothingQuality = 'high';
  }

  function paintRoom() {
    const { canvas: small, context: paint } = room;
    paint.setTransform(small.width / width, 0, 0, small.height / height, 0, 0);
    const wall = paint.createLinearGradient(0, 0, 0, height);
    wall.addColorStop(0, '#fbfaf8');
    wall.addColorStop(0.55, '#f4f2f0');
    wall.addColorStop(1, '#ece4dc');
    paint.fillStyle = wall;
    paint.fillRect(0, 0, width, height);
    const centre = Math.floor(rowCentre.value);
    const share = rowCentre.value - centre;
    const radius = Math.max(height, width * 0.42);
    for (const [place, strength] of [
      [centre, 1 - share],
      [centre + 1, share],
    ] as const) {
      if (strength < 0.01) continue;
      const { colour } = bottleAt(place).data;
      const glow = paint.createRadialGradient(
        middle,
        row.ground,
        0,
        middle,
        row.ground - height * 0.1,
        radius,
      );
      const alpha = Math.round(strength * 34)
        .toString(16)
        .padStart(2, '0');
      glow.addColorStop(0, `${colour}${alpha}`);
      glow.addColorStop(1, `${colour}00`);
      paint.fillStyle = glow;
      paint.fillRect(0, 0, width, height);
    }
  }

  function draw() {
    if (!ready || width === 0) return;
    const close = camera.value;
    const zoom = (near.scale / row.scale) ** close;
    const ground = mix(row.ground, near.ground, close);
    drawRoom();

    // From the outside in, so the middle one is in front.
    const reach = Math.ceil(width / row.spacing / 2) + 1;
    const centre = Math.round(rowCentre.value);
    for (let away = reach; away >= 0; away--) {
      for (const place of away === 0 ? [centre] : [centre - away, centre + away]) {
        const isMain = place === slot;
        const distance = place - rowCentre.value;
        const arrival = ease((age - 0.1 * Math.abs(place - slot)) / 0.9);
        const at: Place = {
          x:
            middle +
            distance * row.spacing * zoom ** 1.25 +
            pointer.x * (isMain ? 7 + close * 9 : 5),
          ground: ground + (1 - arrival) * 60 + pointer.y * (isMain ? 2 + close * 5 : 1),
          scale: row.scale * zoom,
        };
        if (Math.abs(at.x - middle) > width / 2 + at.scale * 360) continue;
        const bottle = bottleAt(place);
        const alpha = arrival * (isMain ? 1 : 1 - ease(close / 0.8));
        if (alpha <= 0) continue;
        bottle.drawShadow(context, at, alpha);
        if (!isMain || !bottle.canOpen) {
          bottle.drawClosed(context, at, alpha, isMain ? 0 : clamp(close * 1.6));
          continue;
        }
        context.globalAlpha = alpha;
        bottle.drawBehind(context, at, open);
        clusters.draw(
          context,
          at.x + pointer.x * 6,
          at.ground - (GROUND - MOUTH) * at.scale,
          261 * at.scale,
          ease(rise),
          bottle.data.colour,
          clearAbove,
        );
        bottle.drawFront(context, at, open, slope);
        context.globalAlpha = 1;
      }
    }
    drawFoot();
  }

  /** The picture fades into the page below it, so there is no edge between the two. */
  function drawFoot() {
    const start = height - Math.min(130, height * 0.16);
    const fade = context.createLinearGradient(0, start, 0, height);
    fade.addColorStop(0, 'rgb(247 245 242 / 0)');
    fade.addColorStop(0.75, 'rgb(247 245 242 / 0.9)');
    fade.addColorStop(1, 'rgb(247 245 242)');
    context.fillStyle = fade;
    context.fillRect(0, start, width, height - start);
  }

  /* ---------- running ---------- */

  function step(now: number) {
    const time = lastTime ? Math.min(0.05, (now - lastTime) / 1000) : 0;
    if (lastTime && !still && age > 1 && sharpness.measure(now - lastTime)) setSharpness();
    lastTime = now;
    // Two half steps keep the springs steady when the browser is slow.
    advance(time / 2);
    advance(time / 2);
    if (!still) draw();
    frame = requestAnimationFrame(step);
  }

  function update() {
    const shouldRun = ready && visible && canMove();
    if (shouldRun && !frame) {
      lastTime = 0;
      frame = requestAnimationFrame(step);
    } else if (!shouldRun && frame) {
      cancelAnimationFrame(frame);
      frame = 0;
      clusters.pause();
    }
  }

  function setSharpness() {
    const density = Math.min(devicePixelRatio || 1, 2) * sharpness.share;
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
    context.setTransform(density, 0, 0, density, 0, 0);
    context.imageSmoothingQuality = 'high';
  }

  function resize() {
    const outer = hero.getBoundingClientRect();
    const inner = stage.getBoundingClientRect();
    width = outer.width;
    height = outer.height;
    middle = width / 2;
    setSharpness();
    room.canvas.width = Math.ceil(width / 8);
    room.canvas.height = Math.ceil(height / 8);
    roomShows = undefined;

    // Phones show one bottle and parts of its neighbours, tablets three, computers five or more.
    const share = width > 700 ? 0.35 : 0.5;
    const scale = Math.min((inner.height - 34) / 1235, (width * share) / 700);
    row = {
      scale,
      ground: inner.bottom - outer.top - 22,
      spacing: clamp(width / 5.3, 700 * scale * 1.12, 700 * scale * 1.75),
    };
    const nearScale = Math.min(scale * 2, (width * (width > 700 ? 0.7 : 0.84)) / 700);
    const mouth = height * (width > 1000 ? 0.52 : 0.55);
    near = { scale: nearScale, ground: mouth + (GROUND - MOUTH) * nearScale };
    // On wide screens the title moves to the side during the close-up.
    const title = find('h1', hero).getBoundingClientRect();
    clearAbove = width > 1000 ? 0 : title.bottom - outer.top;
    events.onLayout(middle, row.ground, 1270 * scale);
    draw();
  }

  /** Shows a bottle without any movement: when paused, or when the visitor prefers a still page. */
  function place(chosen: number) {
    begin(chosen);
    rowCentre.jump(slot);
    camera.jump(0);
    open = 0;
    rise = 0;
    slope = 0;
    age = 10;
    events.onCloseUp(false);
    events.onProgress(index, 0);
    draw();
  }

  new ResizeObserver(resize).observe(hero);
  watchVisibility(hero, (isVisible) => {
    visible = isVisible;
    update();
  });
  onMotionChange(() => {
    update();
    if (prefersReducedMotion() && ready) place(index);
  });

  let lastX = 0;
  hero.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse') return;
    const box = hero.getBoundingClientRect();
    pointer.goalX = ((event.clientX - box.left) / box.width - 0.5) * 2;
    pointer.goalY = ((event.clientY - box.top) / box.height - 0.5) * 2;
    pointer.push = clamp(pointer.push + (event.clientX - lastX) * 0.05, -6, 6);
    lastX = event.clientX;
  });
  hero.addEventListener('pointerleave', () => {
    pointer.goalX = 0;
    pointer.goalY = 0;
  });

  async function prepare() {
    await Promise.all([
      document.fonts.load('600 40px "Inter Tight Variable"'),
      document.fonts.load('500 20px "DM Mono"'),
    ]).catch(() => undefined);
    await Promise.all(bottles.map((bottle) => bottle.loadSmall()));
    ready = true;
    hero.classList.add('is-ready');
    if (prefersReducedMotion() || !canMove()) place(0);
    void bottleAt(0).loadParts();
    update();
  }
  // Without its pictures the hero is still complete: title, search and buttons do not depend on them.
  prepare().catch(() => hero.classList.add('has-no-pictures'));

  const show = (chosen: number) => {
    if (!canMove()) place(chosen);
    else if (camera.value < 0.03 && open === 0) begin(chosen);
    else next = chosen;
  };

  return {
    show,
    /** Moves in on the bottle in the middle straight away. */
    approach() {
      if (canMove() && next === undefined) seconds = Math.max(seconds, TIMES.approach);
    },
    /** The bottle under a point of the page, or nothing during the close-up. */
    bottleUnder(clientX: number, clientY: number) {
      if (camera.value > 0.2) return undefined;
      const box = hero.getBoundingClientRect();
      const x = clientX - box.left;
      const y = clientY - box.top;
      if (y > row.ground + 20 || y < row.ground - 1290 * row.scale) return undefined;
      const place = Math.round((x - middle) / row.spacing + rowCentre.value);
      const centre = middle + (place - rowCentre.value) * row.spacing;
      return Math.abs(x - centre) < 320 * row.scale ? wrap(place, count) : undefined;
    },
    current: () => index,
  };
}
