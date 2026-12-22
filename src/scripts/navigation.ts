/** Navigation bar: phone menu, gliding tab highlight, current section and back to top. */
import { find, findAll } from './dom';
import { prefersReducedMotion } from './motion';

const PHONE_WIDTH = 900; // the same width as in src/styles/navigation.css

export function startNavigation() {
  const bar = find('#site-nav');
  const links = find('#nav-links');
  const menu = find('#nav-menu');
  const indicator = find('.nav-indicator');
  const toTop = find('#to-top');
  const tabs = findAll<HTMLAnchorElement>('li:not(.nav-links-cta) a', links);
  const sections = tabs.map((tab) => document.getElementById(tab.hash.slice(1)));

  let current: HTMLAnchorElement | undefined;
  let pointerInside = false;

  /* phone menu */
  const setMenu = (open: boolean) => {
    links.classList.toggle('is-open', open);
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  };
  menu.addEventListener('click', () => setMenu(!links.classList.contains('is-open')));
  links.addEventListener('click', (event) => {
    if ((event.target as Element).closest('a')) setMenu(false);
  });
  document.addEventListener('click', (event) => {
    if (!(event.target as Element).closest('#site-nav')) setMenu(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !links.classList.contains('is-open')) return;
    setMenu(false);
    menu.focus();
  });

  /* the white plate that glides under the hovered or current tab */
  const moveIndicator = (tab: HTMLAnchorElement | undefined) => {
    if (!tab || innerWidth <= PHONE_WIDTH) {
      indicator.style.opacity = '0';
      return;
    }
    indicator.style.opacity = '1';
    indicator.style.width = `${tab.offsetWidth}px`;
    indicator.style.transform = `translateX(${tab.offsetLeft}px)`;
    indicator.classList.toggle('is-hover', tab !== current);
  };
  const tabFrom = (event: Event) => tabs.find((tab) => tab.contains(event.target as Node | null));

  links.addEventListener('pointerover', (event) => {
    const tab = tabFrom(event);
    if (!tab) return;
    pointerInside = true;
    moveIndicator(tab);
  });
  links.addEventListener('pointerleave', () => {
    pointerInside = false;
    moveIndicator(current);
  });
  links.addEventListener('focusin', (event) => {
    const tab = tabFrom(event);
    if (tab) moveIndicator(tab);
  });
  links.addEventListener('focusout', () => {
    if (!pointerInside) moveIndicator(current);
  });
  new ResizeObserver(() => moveIndicator(current)).observe(links);

  /* current section, scrolled look, back to top */
  const findCurrent = () => {
    if (!sections.some(Boolean)) {
      const onProduct = location.pathname.startsWith('/products/');
      return onProduct ? tabs.find((tab) => tab.hash === '#products') : undefined;
    }
    const atEnd = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
    if (atEnd) return tabs.at(-1);
    const line = innerHeight * 0.4;
    const passed = tabs.filter((_, index) => {
      const section = sections[index];
      return section && section.getBoundingClientRect().top <= line;
    });
    return passed.at(-1) ?? tabs[0];
  };

  const update = () => {
    const next = findCurrent();
    for (const tab of tabs) {
      tab.classList.toggle('is-current', tab === next);
      if (tab === next) tab.setAttribute('aria-current', 'true');
      else tab.removeAttribute('aria-current');
    }
    if (next !== current) {
      current = next;
      if (!pointerInside) moveIndicator(current);
    }
    bar.classList.toggle('is-scrolled', scrollY > 8);
    toTop.classList.toggle('is-visible', scrollY > 900);
  };

  let queued = false;
  const queueUpdate = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      update();
    });
  };
  addEventListener('scroll', queueUpdate, { passive: true });
  addEventListener('resize', queueUpdate);

  toTop.addEventListener('click', () => {
    scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    find('.brand', bar).focus({ preventScroll: true });
  });

  update();
  // Let the first position settle before movement becomes animated.
  requestAnimationFrame(() => requestAnimationFrame(() => indicator.classList.add('is-ready')));
  void document.fonts.ready.then(() => moveIndicator(current));
}
