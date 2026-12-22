/** World map: draws the route to one country after another and marks its name in the list. */
import { find, findAll } from './dom';
import { canMove, onMotionChange, prefersReducedMotion, watchVisibility } from './motion';

const SECONDS_PER_COUNTRY = 2.4;

const map = find('#world-map');
const caption = find('.map-caption-country', map);
const names = findAll('li', map);
const routes = findAll<SVGGElement>('.map-route', map);

let active = -1;
let visible = false;
let hovered = false;
let timer = 0;

function show(index: number) {
  active = index;
  routes.forEach((route, position) => route.classList.toggle('is-active', position === index));
  names.forEach((name, position) => name.classList.toggle('is-active', position === index));
  caption.textContent = names[index]?.textContent ?? '';
}

function update() {
  const running = visible && canMove();
  map.classList.toggle('is-running', running);
  clearInterval(timer);
  if (!running || hovered) return;
  if (active < 0) show(0);
  timer = window.setInterval(() => show((active + 1) % names.length), SECONDS_PER_COUNTRY * 1000);
}

// Pointing at a country's name shows its route.
names.forEach((name, index) => {
  name.addEventListener('pointerenter', () => {
    hovered = true;
    show(index);
    update();
  });
  name.addEventListener('pointerleave', () => {
    hovered = false;
    update();
  });
});

if (prefersReducedMotion()) show(0);
watchVisibility(map, (isVisible) => {
  visible = isVisible;
  update();
});
onMotionChange(update);
