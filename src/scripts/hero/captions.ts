/** The words around the bottles: name, facts, progress bars and the plus button on the bottle. */
import { find, findAll } from '../dom';
import { prefersReducedMotion } from '../motion';

export interface Caption {
  name: string;
  code: string;
  path: string;
  facts: { value: string; note: string }[];
}

const FADE_MS = 240;

export function startCaptions(
  hero: HTMLElement,
  captions: Caption[],
  actions: { choose: (index: number) => void; approach: () => void },
) {
  const dock = find('.hero-dock', hero);
  const code = find('[data-show="code"]', dock);
  const name = find('[data-show="name"]', dock);
  const link = find<HTMLAnchorElement>('[data-show="link"]', dock);
  const facts = findAll('.hero-facts > li', hero).map((fact) => ({
    value: find('.hero-fact-value', fact),
    note: find('.hero-fact-note', fact),
  }));
  const plus = find<HTMLButtonElement>('.hero-plus', hero);
  const segments = findAll('.hero-segment', hero).map((button) => ({
    button,
    bar: find('i', button),
  }));
  let shown = 0;
  let timer = 0;

  segments.forEach(({ button }, index) =>
    button.addEventListener('click', () => actions.choose(index)),
  );
  plus.addEventListener('click', actions.approach);

  function fill(index: number) {
    const caption = captions[index];
    if (!caption) return;
    code.textContent = caption.code;
    name.textContent = caption.name;
    link.href = caption.path;
    link.setAttribute('aria-label', `View product: ${caption.name}`);
    plus.setAttribute('aria-label', `Look inside: ${caption.name}`);
    facts.forEach(({ value, note }, position) => {
      value.textContent = caption.facts[position]?.value ?? '';
      note.textContent = caption.facts[position]?.note ?? '';
    });
    dock.classList.remove('is-switching');
  }

  return {
    progress(index: number, share: number) {
      segments.forEach(({ bar }, position) => {
        bar.style.transform = `scaleX(${position === index ? share.toFixed(4) : 0})`;
      });
      if (index === shown) return;
      shown = index;
      segments.forEach(({ button }, position) =>
        button.setAttribute('aria-pressed', String(position === index)),
      );
      clearTimeout(timer);
      if (prefersReducedMotion()) {
        fill(index);
        return;
      }
      dock.classList.add('is-switching');
      timer = window.setTimeout(() => fill(index), FADE_MS);
    },
    closeUp(close: boolean) {
      hero.classList.toggle('is-close', close);
    },
    layout(x: number, ground: number, height: number) {
      plus.style.translate = `${x}px ${ground - height * 0.09}px`;
    },
  };
}
