/**
 * World map: lights up one country after another and draws the route to it from Dhaka. Choosing a
 * country, by mouse, touch or keyboard, shows its route and holds the map for a while.
 */
import { find, findAll } from './dom';
import { canMove, onMotionChange, prefersReducedMotion, watchVisibility } from './motion';

const COUNTRY_MS = 2600;
const HOLD_MS = 7000;

const map = find('#world-map');
const scroller = find('.map-scroll', map);
const tip = find('.map-tip', map);
const lands = findAll<SVGPathElement>('.map-country', map);
const routes = findAll<SVGGElement>('.map-route', map);
const buttons = findAll<HTMLButtonElement>('.map-button', map);

let active = -1;
let visible = false;
let pointed = false;
let heldUntil = 0;
let timer = 0;

/** Phones show a part of the map at a time: bring the country into view, without moving the page. */
function centre(share: number) {
  const room = scroller.scrollWidth - scroller.clientWidth;
  if (room <= 0) return;
  scroller.scrollTo({
    left: share * scroller.scrollWidth - scroller.clientWidth / 2,
    behavior: prefersReducedMotion() ? 'auto' : 'smooth',
  });
}

function show(index: number) {
  const button = buttons[index];
  if (!button) return;
  active = index;
  for (const group of [lands, routes]) {
    group.forEach((element, position) => element.classList.toggle('is-active', position === index));
  }
  // The active country is drawn last, so nothing covers its route.
  const route = routes[index];
  route?.parentNode?.insertBefore(route, find('.map-home-ring', map));
  buttons.forEach((other) => other.setAttribute('aria-pressed', String(other === button)));

  const x = Number(button.dataset.x);
  const y = Number(button.dataset.y);
  tip.textContent = button.textContent.trim();
  tip.style.left = `${x * 100}%`;
  tip.style.top = `${y * 100}%`;
  tip.classList.toggle('is-below', y < 0.25);
  centre(x);
}

function schedule() {
  clearTimeout(timer);
  const running = visible && canMove();
  map.classList.toggle('is-running', running);
  if (!running || pointed) return;
  if (active < 0) show(0);
  const wait = Math.max(COUNTRY_MS, heldUntil - performance.now());
  timer = window.setTimeout(() => {
    show((active + 1) % buttons.length);
    schedule();
  }, wait);
}

buttons.forEach((button, index) => {
  const choose = () => {
    heldUntil = performance.now() + HOLD_MS;
    show(index);
    schedule();
  };
  button.addEventListener('click', choose);
  button.addEventListener('focus', () => {
    if (button.matches(':focus-visible')) choose();
  });
  button.addEventListener('pointerenter', (event) => {
    if (event.pointerType !== 'mouse') return;
    pointed = true;
    show(index);
    schedule();
  });
  button.addEventListener('pointerleave', () => {
    if (!pointed) return;
    pointed = false;
    schedule();
  });
});

/** Where the map is wider than the screen, the keyboard can scroll it too. */
function updateScrolling() {
  if (scroller.scrollWidth > scroller.clientWidth) scroller.tabIndex = 0;
  else scroller.removeAttribute('tabindex');
}
updateScrolling();
addEventListener('resize', updateScrolling);

if (prefersReducedMotion()) show(0);
watchVisibility(map, (isVisible) => {
  visible = isVisible;
  schedule();
});
onMotionChange(schedule);
