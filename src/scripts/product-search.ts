/**
 * Product search in the hero. Suggestions appear while typing and lead to the product's page;
 * pressing the button shows all matches in the full list.
 */
import { find, findAll } from './dom';

export interface SearchableProduct {
  name: string;
  path: string;
}

const MAX_SUGGESTIONS = 6;

/** Names that start with the text come first, then names that contain it. */
export function matchProducts(products: SearchableProduct[], text: string) {
  const query = text.trim().toLowerCase();
  if (!query) return [];
  const starts = products.filter(({ name }) => name.toLowerCase().startsWith(query));
  const contains = products.filter(
    ({ name }) => !name.toLowerCase().startsWith(query) && name.toLowerCase().includes(query),
  );
  return [...starts, ...contains].slice(0, MAX_SUGGESTIONS);
}

export function startProductSearch(
  products: SearchableProduct[],
  showResults: (query: string) => void,
) {
  const form = find<HTMLFormElement>('#product-search');
  const input = find<HTMLInputElement>('input', form);
  const list = find('#product-suggestions');
  let active = -1;

  const options = () => findAll('[role="option"]', list);

  function close() {
    list.hidden = true;
    active = -1;
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
  }

  function setActive(index: number) {
    active = index;
    options().forEach((option, position) =>
      option.setAttribute('aria-selected', String(position === index)),
    );
    const option = options()[index];
    if (option) input.setAttribute('aria-activedescendant', option.id);
    else input.removeAttribute('aria-activedescendant');
  }

  function open() {
    const matches = matchProducts(products, input.value);
    list.replaceChildren(
      ...matches.map(({ name, path }, index) => {
        const option = document.createElement('li');
        option.id = `product-suggestion-${index}`;
        option.setAttribute('role', 'option');
        option.setAttribute('aria-selected', 'false');
        option.dataset.path = path;
        option.textContent = name;
        return option;
      }),
    );
    if (matches.length === 0) {
      close();
      return;
    }
    list.hidden = false;
    active = -1;
    input.setAttribute('aria-expanded', 'true');
    input.removeAttribute('aria-activedescendant');
  }

  const goTo = (option: HTMLElement | undefined) => {
    if (option?.dataset.path) location.assign(option.dataset.path);
  };

  input.addEventListener('input', open);
  input.addEventListener('focus', open);
  input.addEventListener('blur', close);
  input.addEventListener('keydown', (event) => {
    const count = options().length;
    if (event.key === 'Escape' && !list.hidden) {
      event.preventDefault(); // close the suggestions before the browser clears the field
      close();
    } else if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && count > 0) {
      event.preventDefault();
      if (list.hidden) open();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setActive(active < 0 && step < 0 ? count - 1 : (active + step + count) % count);
    } else if (event.key === 'Enter' && active >= 0) {
      event.preventDefault();
      goTo(options()[active]);
    }
  });
  // Pressing a suggestion must not take the focus away first, because that closes the list.
  list.addEventListener('pointerdown', (event) => event.preventDefault());
  list.addEventListener('click', (event) => {
    goTo((event.target as Element).closest<HTMLElement>('[role="option"]') ?? undefined);
  });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    close();
    showResults(input.value.trim());
  });
}
