/**
 * Product search in the navigation bar. The icon opens a field; suggestions appear while typing and lead
 * to the product's page; pressing the icon again, or Enter, shows all matches in the full list.
 */
import { find, findAll } from './dom';

export interface SearchableProduct {
  name: string;
  path: string;
  /** A short word beside the name: the monograph, or the product group. */
  tag?: string | undefined;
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

export function startProductSearch() {
  const form = find<HTMLFormElement>('#product-search');
  const input = find<HTMLInputElement>('input', form);
  const toggle = find<HTMLButtonElement>('.nav-search-toggle', form);
  const list = find('#product-suggestions', form);
  let products: SearchableProduct[] | undefined;
  let isOpen = false;
  let active = -1;

  /* ---------- the names are loaded when somebody starts to search ---------- */

  async function loadProducts() {
    if (products) return;
    products = [];
    try {
      const response = await fetch('/products.json');
      if (response.ok) products = (await response.json()) as SearchableProduct[];
    } catch {
      // Without suggestions the search still works: it opens the full list.
    }
    if (document.activeElement === input) suggest();
  }

  /* ---------- opening and closing the field ---------- */

  function open() {
    if (isOpen) return;
    isOpen = true;
    form.classList.add('is-open');
    toggle.setAttribute('aria-expanded', 'true');
    toggle.setAttribute('aria-label', 'Show results');
    input.focus({ preventScroll: true });
    void loadProducts();
  }

  function close(returnFocus = false) {
    if (!isOpen) return;
    isOpen = false;
    closeList();
    form.classList.remove('is-open');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'Search products');
    if (returnFocus) toggle.focus({ preventScroll: true });
  }

  /* ---------- suggestions ---------- */

  const options = () => findAll('[role="option"]', list);

  function closeList() {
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

  function createOption({ name, path, tag }: SearchableProduct, index: number) {
    const option = document.createElement('li');
    option.id = `product-suggestion-${index}`;
    option.setAttribute('role', 'option');
    option.setAttribute('aria-selected', 'false');
    option.dataset.path = path;
    const label = document.createElement('span');
    label.textContent = name;
    option.append(label);
    if (tag) {
      const note = document.createElement('small');
      note.className = 'mono';
      note.textContent = tag;
      option.append(note);
    }
    return option;
  }

  function suggest() {
    const matches = matchProducts(products ?? [], input.value);
    list.replaceChildren(...matches.map(createOption));
    if (matches.length === 0) {
      closeList();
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

  input.addEventListener('input', suggest);
  input.addEventListener('focus', suggest);
  input.addEventListener('keydown', (event) => {
    const count = options().length;
    if (event.key === 'Escape') {
      event.preventDefault(); // the suggestions close first, then the field
      if (list.hidden) close(true);
      else closeList();
    } else if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && count > 0) {
      event.preventDefault();
      if (list.hidden) suggest();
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

  find('.nav-search-close', form).addEventListener('click', () => {
    input.value = '';
    close(true);
  });
  document.addEventListener('pointerdown', (event) => {
    if (!form.contains(event.target as Node)) close();
  });
  form.addEventListener('focusout', (event) => {
    if (event.relatedTarget && !form.contains(event.relatedTarget as Node)) close();
  });

  form.addEventListener('submit', (event) => {
    if (!isOpen) {
      event.preventDefault();
      open();
      return;
    }
    const query = input.value.trim();
    // The home page shows the matches in its own list. Other pages open the home page with the search.
    const handled = !document.dispatchEvent(
      new CustomEvent('product-search', { detail: query, cancelable: true }),
    );
    if (handled) event.preventDefault();
    close();
  });
}
