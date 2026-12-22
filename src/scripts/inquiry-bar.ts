/** The "add to inquiry" buttons on every page, and the bar at the bottom of the screen. */
import { MAX_PRODUCTS } from '../lib/inquiry-options';
import { find, findAll } from './dom';
import {
  addToInquiry,
  inquiryItems,
  isInInquiry,
  onInquiryChange,
  removeFromInquiry,
} from './inquiry-list';
import { watchVisibility } from './motion';

const phone = matchMedia('(max-width: 900px)');
const SCROLLED = 300;

const countText = (count: number) =>
  `${count} ${count === 1 ? 'product' : 'products'} in your inquiry`;

/** Makes every button show whether its product is chosen. */
export function updateToggles() {
  for (const button of findAll('[data-inquiry-toggle]')) {
    const chosen = isInInquiry(button.dataset.inquiryToggle ?? '');
    button.setAttribute('aria-pressed', String(chosen));
  }
}

export function startInquiryBar() {
  const bar = find('#inquiry-bar');
  const count = find('.inquiry-bar-count', bar);
  const announcement = find('#inquiry-announcement');
  const contact = document.querySelector('#contact');
  let contactVisible = false;

  function updateBar() {
    const chosen = inquiryItems().length;
    count.hidden = chosen === 0;
    count.textContent = countText(chosen);
    const wanted = chosen > 0 || (phone.matches && scrollY > SCROLLED);
    // The form itself is on screen: the bar would only be in the way.
    bar.classList.toggle('is-visible', wanted && !contactVisible);
  }

  document.addEventListener('click', (event) => {
    const button = (event.target as Element).closest<HTMLElement>('[data-inquiry-toggle]');
    const name = button?.dataset.inquiryToggle;
    if (!name) return;
    if (isInInquiry(name)) {
      removeFromInquiry(name);
      announcement.textContent = `${name} removed. ${countText(inquiryItems().length)}.`;
    } else if (addToInquiry(name)) {
      announcement.textContent = `${name} added. ${countText(inquiryItems().length)}.`;
    } else {
      const full = `One inquiry can hold ${MAX_PRODUCTS} products.`;
      announcement.textContent = full;
      count.textContent = full;
    }
  });

  onInquiryChange(() => {
    updateToggles();
    updateBar();
  });
  addEventListener('scroll', updateBar, { passive: true });
  phone.addEventListener('change', updateBar);
  if (contact) {
    watchVisibility(contact, (visible) => {
      contactVisible = visible;
      updateBar();
    });
  }
  updateToggles();
  updateBar();
}
