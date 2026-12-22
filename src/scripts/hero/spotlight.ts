/** The card and progress bars under the scene that name the product on show. */
import { find, findAll } from '../dom';
import { prefersReducedMotion } from '../motion';
import type { SceneProduct } from './vial';

const FADE_MS = 260;
const twoDigits = (value: number) => String(value).padStart(2, '0');

export function startSpotlight(
  hero: HTMLElement,
  products: SceneProduct[],
  onChoose: (index: number) => void,
) {
  const card = find('.spotlight', hero);
  const vials = findAll('.spotlight-vial > span', card);
  const code = find('[data-spotlight="code"]', card);
  const name = find('[data-spotlight="name"]', card);
  const request = find('[data-request]', card);
  const counter = find('.scene-count', hero);
  const segments = findAll('.scene-segment', hero).map((button) => ({
    button,
    bar: find('i', button),
  }));
  let shown = 0;
  let timer = 0;

  segments.forEach(({ button }, index) => button.addEventListener('click', () => onChoose(index)));

  function fill(index: number) {
    const product = products[index];
    if (!product) return;
    vials.forEach((vial, position) => (vial.hidden = position !== index));
    code.textContent = product.code;
    name.textContent = product.name;
    request.dataset.product = product.name;
    request.setAttribute('aria-label', `Request details for ${product.name}`);
    card.classList.remove('is-switching');
  }

  return {
    update(index: number, progress: number) {
      segments.forEach(({ bar }, position) => {
        bar.style.width = position === index ? `${(progress * 100).toFixed(2)}%` : '0%';
      });
      if (index === shown) return;
      shown = index;
      segments.forEach(({ button }, position) =>
        button.setAttribute('aria-pressed', String(position === index)),
      );
      counter.textContent = `${twoDigits(index + 1)} / ${twoDigits(products.length)}`;
      clearTimeout(timer);
      if (prefersReducedMotion()) {
        fill(index);
      } else {
        card.classList.add('is-switching');
        timer = window.setTimeout(() => fill(index), FADE_MS);
      }
    },
  };
}
