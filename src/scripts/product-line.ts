/**
 * The product line: vials ride a slow conveyor through a soft centre light and slow down as each
 * one passes it. The line waits on hover, keyboard focus and touch, stops off screen, and never
 * rolls by itself with reduced motion. It can be dragged, swiped or moved with the arrow keys.
 */
import { find, findAll } from './dom';
import { canMove, onMotionChange, prefersReducedMotion, watchVisibility } from './motion';

/* speed profile: 4.6 seconds per vial on average, slow at the light, quicker in between */
const SLOWDOWN = 0.8;
const BASE_SPEED = 1 / (4.6 * Math.sqrt(1 - SLOWDOWN * SLOWDOWN));
/* the spring that brings a chosen vial to the light */
const STIFFNESS = 64;
const DAMPING = 16;
const BELT_STRIPE = 18;

interface Drag {
  pointer: number;
  startX: number;
  startOffset: number;
  lastX: number;
  lastTime: number;
  speed: number;
  moved: boolean;
}

export interface ProductLine {
  /** Brings a vial to the light. */
  select: (index: number) => void;
  /** Scrolls the page to the line when it is out of view. */
  reveal: () => void;
}

export function startProductLine(onSelect: (index: number) => void): ProductLine {
  const line = find('#product-line');
  const view = find('.line-view', line);
  const track = find('.line-track', line);
  const belt = find('.line-belt i', line);
  const slots = findAll('li', track).map((slot) => ({
    slot,
    button: find('.line-item', slot),
    vial: find('.line-vial', slot),
    glint: find('.vial-glint', slot),
    capGlint: find('.vial-cap-glint', slot),
    shadow: find('.vial-shadow', slot),
  }));
  const count = slots.length;

  let selected = 0;
  let offset = 0; // which vial is under the light; fractions are positions in between
  let velocity = 0;
  let target: number | undefined;
  let rolling = 0; // eases between 0 (still) and 1 (rolling)
  let spacing = 200;
  let hiddenBeyond = 600;
  let visible = false;
  let hovered = false;
  let keyboard = false;
  let waitUntil = 0;
  let waitTimer = 0;
  let wheelTimer = 0;
  let frame = 0;
  let lastTime = 0;
  let drag: Drag | undefined;
  let ignoreClick = false;

  /** Signed distance from the light, in vials, the short way around the loop. */
  const distance = (index: number) =>
    ((((index - offset) % count) + count * 1.5) % count) - count / 2;

  function measure() {
    const width = view.clientWidth;
    const slotWidth = slots[0]!.slot.offsetWidth;
    spacing = Math.max(slotWidth + 14, (width / 2 + slotWidth / 2) / 2.95);
    hiddenBeyond = width / 2 + slotWidth;
  }

  function place() {
    slots.forEach((item, index) => {
      const away = distance(index);
      const x = away * spacing;
      item.slot.style.transform = `translate3d(${x.toFixed(1)}px,0,0)`;
      if (Math.abs(x) > hiddenBeyond) return;

      // The light's reflection slides around the glass as the vial passes it.
      const angle = -Math.atan((away + 0.4) * 1.2) * 0.62;
      const side = Math.sin(angle);
      const squeeze = Math.cos(angle).toFixed(3);
      item.vial.style.scale = (0.8 + 0.2 * Math.exp(-2 * away * away)).toFixed(4);
      item.glint.setAttribute(
        'transform',
        `translate(${(50 + 38 * side).toFixed(2)} 0) scale(${squeeze} 1)`,
      );
      item.capGlint.setAttribute(
        'transform',
        `translate(${(50 + 25 * side).toFixed(2)} 0) scale(${squeeze} 1)`,
      );
      item.shadow.setAttribute('cx', (50 + Math.max(-12, Math.min(12, away * 7))).toFixed(1));
    });
    const stripe = (((offset * spacing) % BELT_STRIPE) + BELT_STRIPE) % BELT_STRIPE;
    belt.style.transform = `translate3d(${(-stripe).toFixed(1)}px,0,0)`;
  }

  const mayRoll = () =>
    visible && canMove() && !hovered && !keyboard && !drag && performance.now() >= waitUntil;

  function springToTarget(goal: number, seconds: number) {
    velocity += (-STIFFNESS * (offset - goal) - DAMPING * velocity) * seconds;
    offset += velocity * seconds;
    if (Math.abs(offset - goal) < 4e-4 && Math.abs(velocity) < 4e-3) {
      offset = goal;
      velocity = 0;
      target = undefined;
    }
  }

  function roll(seconds: number) {
    const go = mayRoll();
    rolling += ((go ? 1 : 0) - rolling) * (1 - Math.exp(-seconds * (go ? 1.4 : 6)));
    if (!go && rolling < 0.002) rolling = 0;
    const phase = 2 * Math.PI * (offset - Math.floor(offset));
    velocity = rolling * BASE_SPEED * (1 - SLOWDOWN * Math.cos(phase));
    offset += velocity * seconds;
  }

  function step(time: number) {
    const seconds = lastTime ? Math.min(0.05, (time - lastTime) / 1000) : 0;
    lastTime = time;
    if (!drag) {
      if (target !== undefined) springToTarget(target, seconds);
      else roll(seconds);
    }
    place();
    const busy = drag !== undefined || target !== undefined || rolling > 0 || mayRoll();
    frame = visible && !document.hidden && busy ? requestAnimationFrame(step) : 0;
    if (!frame) lastTime = 0;
  }

  function wake() {
    if (!frame && visible && !document.hidden) frame = requestAnimationFrame(step);
  }

  function wait(milliseconds: number) {
    waitUntil = Math.max(waitUntil, performance.now() + milliseconds);
    clearTimeout(waitTimer);
    waitTimer = window.setTimeout(wake, waitUntil - performance.now() + 30);
  }

  function goTo(position: number) {
    rolling = 0;
    if (prefersReducedMotion() || !visible) {
      offset = position;
      velocity = 0;
      target = undefined;
      place();
    } else {
      target = position;
      wake();
    }
  }

  function select(index: number, focus = false) {
    selected = ((index % count) + count) % count;
    slots.forEach(({ button }, position) => {
      button.setAttribute('aria-pressed', String(position === selected));
      button.tabIndex = position === selected ? 0 : -1;
    });
    onSelect(selected);
    goTo(offset + distance(selected));
    wait(5000);
    if (focus) slots[selected]!.button.focus({ preventScroll: true });
  }

  /* choosing a vial */
  track.addEventListener('click', (event) => {
    const button = (event.target as Element).closest('.line-item');
    const index = slots.findIndex((item) => item.button === button);
    if (index >= 0) select(index);
  });
  track.addEventListener('keydown', (event) => {
    const moves: Record<string, number> = {
      ArrowRight: selected + 1,
      ArrowLeft: selected - 1,
      Home: 0,
      End: count - 1,
    };
    const next = moves[event.key];
    if (next === undefined) return;
    event.preventDefault();
    select(next, true);
  });
  find('#line-previous').addEventListener('click', () => select(selected - 1));
  find('#line-next').addEventListener('click', () => select(selected + 1));

  /* waiting while someone looks */
  line.addEventListener('pointerenter', (event) => {
    if (event.pointerType === 'mouse') hovered = true;
  });
  line.addEventListener('pointerleave', (event) => {
    if (event.pointerType !== 'mouse') return;
    hovered = false;
    wait(900);
  });
  line.addEventListener('focusin', (event) => {
    const focused = event.target as Element;
    if (!focused.matches(':focus-visible')) return;
    keyboard = true;
    const index = slots.findIndex((item) => item.button === focused);
    if (index >= 0 && target === undefined && Math.abs(distance(index)) > 0.02) {
      goTo(offset + distance(index));
    }
  });
  line.addEventListener('focusout', (event) => {
    if (line.contains(event.relatedTarget as Node | null)) return;
    keyboard = false;
    wait(1500);
  });

  /* dragging and swiping: the line settles with a vial under the light */
  view.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    drag = {
      pointer: event.pointerId,
      startX: event.clientX,
      startOffset: offset,
      lastX: event.clientX,
      lastTime: event.timeStamp,
      speed: 0,
      moved: false,
    };
    target = undefined;
    rolling = 0;
    velocity = 0;
    if (event.pointerType !== 'mouse') wait(5000);
    wake();
  });
  view.addEventListener('pointermove', (event) => {
    if (!drag || event.pointerId !== drag.pointer) return;
    if (!drag.moved) {
      if (Math.abs(event.clientX - drag.startX) < 7) return;
      drag.moved = true;
      drag.startX = drag.lastX = event.clientX;
      drag.startOffset = offset;
      view.setPointerCapture(drag.pointer);
      view.classList.add('is-dragging');
    }
    offset = drag.startOffset - (event.clientX - drag.startX) / spacing;
    const seconds = (event.timeStamp - drag.lastTime) / 1000;
    if (seconds > 0) {
      drag.speed = drag.speed * 0.5 - ((event.clientX - drag.lastX) / spacing / seconds) * 0.5;
    }
    drag.lastX = event.clientX;
    drag.lastTime = event.timeStamp;
  });
  const endDrag = (event: PointerEvent) => {
    if (!drag || event.pointerId !== drag.pointer) return;
    const { moved, lastTime: lastMove, speed } = drag;
    drag = undefined;
    view.classList.remove('is-dragging');
    if (moved) {
      ignoreClick = true;
      setTimeout(() => (ignoreClick = false), 0);
      velocity = event.timeStamp - lastMove > 90 ? 0 : speed;
      goTo(Math.round(offset + Math.max(-2, Math.min(2, velocity * 0.3))));
    }
    wait(event.pointerType === 'mouse' ? 2500 : 5000);
    wake();
  };
  view.addEventListener('pointerup', endDrag);
  view.addEventListener('pointercancel', endDrag);
  view.addEventListener(
    'click',
    (event) => {
      if (!ignoreClick) return;
      event.stopPropagation();
      event.preventDefault();
      ignoreClick = false;
    },
    true,
  );
  view.addEventListener(
    'wheel',
    (event) => {
      if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return; // normal page scrolling
      event.preventDefault();
      const unit = [1, 16, view.clientWidth][event.deltaMode] ?? 1;
      target = undefined;
      rolling = 0;
      velocity = 0;
      offset += (event.deltaX * unit) / spacing;
      place();
      wait(3000);
      clearTimeout(wheelTimer);
      wheelTimer = window.setTimeout(() => goTo(Math.round(offset)), 160);
    },
    { passive: false },
  );

  new ResizeObserver(() => {
    measure();
    place();
  }).observe(view);
  watchVisibility(view, (isVisible) => {
    visible = isVisible;
    wake();
  });
  onMotionChange(wake);

  return {
    select,
    reveal() {
      const box = line.getBoundingClientRect();
      if (box.bottom >= 80 && box.top <= innerHeight - 120) return;
      const behavior = prefersReducedMotion() ? 'auto' : 'smooth';
      line.scrollIntoView({ behavior, block: 'center' });
    },
  };
}
