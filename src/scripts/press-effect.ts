/** The burst behind a pressed button: ripple, glow, two rings and small pellets. Decoration only. */
import { prefersReducedMotion } from './motion';

const PRESSABLE = '.btn, .nav-links a, .hotspot-button';
const EASE_OUT = 'cubic-bezier(.2,.7,.25,1)';
const BURST_MS = 1500;

const piece = (layer: Element, className: string) => {
  const element = document.createElement('i');
  element.className = className;
  layer.append(element);
  return element;
};

function addGlow(layer: Element) {
  piece(layer, 'press-glow').animate(
    [
      { opacity: 0, transform: 'scale(.85)' },
      { opacity: 1, transform: 'scale(1)', offset: 0.25 },
      { opacity: 0.7, transform: 'scale(1.12)', offset: 0.6 },
      { opacity: 0, transform: 'scale(1.28)' },
    ],
    { duration: 950, easing: 'ease-out', fill: 'both' },
  );
}

function addRings(layer: Element) {
  for (const index of [0, 1]) {
    const reach = `-${14 + index * 14}px`;
    piece(layer, 'press-ring').animate(
      [
        { inset: '0px', opacity: 0.95, easing: EASE_OUT },
        { inset: reach, opacity: 0 },
      ],
      { duration: 900 + index * 250, delay: index * 120, fill: 'both' },
    );
  }
}

function addPellets(layer: Element, box: DOMRect, x: number, y: number, count: number) {
  for (let index = 0; index < count; index++) {
    const shape = index % 4 === 0 ? ' is-capsule' : index % 4 === 2 ? ' is-hex' : '';
    const pellet = piece(layer, `press-pellet${shape}`);
    pellet.style.left = `${x}px`;
    pellet.style.top = `${y}px`;

    const angle = (index / count) * Math.PI * 2 + Math.random() * 0.6;
    const endX = box.width / 2 + Math.cos(angle) * (box.width / 2 + 12 + Math.random() * 30) - x;
    const endY = box.height / 2 + Math.sin(angle) * (box.height / 2 + 10 + Math.random() * 24) - y;
    const scale = 0.7 + Math.random() * 0.6;
    const turn = Math.random() * 300 - 150;
    pellet.animate(
      [
        { transform: 'translate(0px,0px) rotate(0deg) scale(.3)', easing: EASE_OUT },
        { transform: `translate(${endX}px,${endY}px) rotate(${turn}deg) scale(${scale})` },
      ],
      { duration: 950 + Math.random() * 350, fill: 'both' },
    );
    pellet.animate(
      [{ opacity: 0 }, { opacity: 1, offset: 0.12 }, { opacity: 1, offset: 0.62 }, { opacity: 0 }],
      { duration: 950, fill: 'both' },
    );
  }
}

function press(target: HTMLElement, clientX: number, clientY: number) {
  if (prefersReducedMotion() || target.matches(':disabled, [aria-disabled="true"]')) return;
  const box = target.getBoundingClientRect();
  const x = clientX - box.left;
  const y = clientY - box.top;

  target.style.setProperty('--rx', `${x}px`);
  target.style.setProperty('--ry', `${y}px`);
  target.animate(
    [
      { '--rs': '0px', '--ro': 1 },
      { '--rs': `${Math.round(Math.max(box.width, box.height) * 1.4)}px`, '--ro': 0 },
    ] as Keyframe[],
    { duration: 700, easing: 'cubic-bezier(.2,.7,.3,1)' },
  );

  const layer = document.createElement('span');
  layer.className = 'press-burst';
  layer.setAttribute('aria-hidden', 'true');
  addGlow(layer);
  addRings(layer);
  addPellets(layer, box, x, y, target.matches('.btn') ? 16 : 10);
  target.prepend(layer);
  setTimeout(() => layer.remove(), BURST_MS);
}

export function startPressEffect() {
  document.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    const target = (event.target as Element).closest<HTMLElement>(PRESSABLE);
    if (target) press(target, event.clientX, event.clientY);
  });

  document.addEventListener('keydown', (event) => {
    const target = document.activeElement;
    if (!(target instanceof HTMLElement) || !target.matches(PRESSABLE) || event.repeat) return;
    if (event.key !== 'Enter' && !(event.key === ' ' && target.matches('button'))) return;
    const box = target.getBoundingClientRect();
    press(target, box.left + box.width / 2, box.top + box.height / 2);
  });

  // A soft light follows the cursor across a hovered button and along the edge of a hovered card.
  document.addEventListener(
    'pointermove',
    (event) => {
      const target = event.target as Element;
      for (const [selector, x, y] of [
        ['.btn', '--mx', '--my'],
        ['.card', '--light-x', '--light-y'],
      ] as const) {
        const element = target.closest<HTMLElement>(selector);
        if (!element) continue;
        const box = element.getBoundingClientRect();
        element.style.setProperty(x, `${event.clientX - box.left}px`);
        element.style.setProperty(y, `${event.clientY - box.top}px`);
      }
    },
    { passive: true },
  );
}
