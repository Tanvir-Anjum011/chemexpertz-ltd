/**
 * One place that decides whether things may move. Motion stops when the visitor presses any
 * pause button, asks for reduced motion in their system settings, or hides the tab.
 */
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const listeners = new Set<() => void>();
let paused = false;

export const prefersReducedMotion = () => reducedMotion.matches;
export const isPaused = () => paused;
export const canMove = () => !paused && !reducedMotion.matches && !document.hidden;

/** Calls `listener` whenever the answer to `canMove` may have changed. */
export function onMotionChange(listener: () => void) {
  listeners.add(listener);
}
const notify = () => listeners.forEach((listener) => listener());

function setPaused(next: boolean) {
  paused = next;
  document.documentElement.classList.toggle('is-paused', next);
  for (const button of document.querySelectorAll<HTMLElement>('[data-motion-toggle]')) {
    const label = `${next ? 'Play' : 'Pause'} ${button.dataset.motionToggle}`;
    button.setAttribute('aria-label', label);
    button.title = label;
  }
  notify();
}

export function startMotionControls() {
  for (const button of document.querySelectorAll('[data-motion-toggle]')) {
    button.addEventListener('click', () => setPaused(!paused));
  }
  document.addEventListener('visibilitychange', notify);
  reducedMotion.addEventListener('change', notify);
}

/** Calls `callback` with true when the element enters the screen (or comes near it), false when it leaves. */
export function watchVisibility(
  element: Element,
  callback: (visible: boolean) => void,
  options: IntersectionObserverInit = {},
) {
  new IntersectionObserver(
    (entries) => callback(entries.at(-1)?.isIntersecting ?? false),
    options,
  ).observe(element);
}
