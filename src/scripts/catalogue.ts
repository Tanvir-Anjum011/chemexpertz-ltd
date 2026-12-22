/** Search, group filters and folded groups of the full product list. */
import { find, findAll } from './dom';
import { prefersReducedMotion } from './motion';

export function startCatalogue() {
  const catalogue = find('#catalogue');
  const search = find<HTMLInputElement>('#catalogue-search');
  const empty = find('.catalogue-empty', catalogue);
  const count = find('#catalogue-count');
  const filters = findAll('[data-filter]', catalogue);
  const groups = findAll('[data-group]', catalogue).map((element) => ({
    element,
    items: findAll('.catalogue-item', element).map((item) => ({
      item,
      name: find('.item-name', item).textContent.trim(),
      path: find<HTMLAnchorElement>('.item-link', item).pathname,
    })),
  }));
  let chosenGroup = '';

  function update() {
    const query = search.value.trim().toLowerCase();
    let shown = 0;
    for (const { element, items } of groups) {
      const groupMatches = !chosenGroup || element.dataset.group === chosenGroup;
      let shownHere = 0;
      for (const { item, name } of items) {
        item.hidden = !groupMatches || !name.toLowerCase().includes(query);
        if (!item.hidden) shownHere++;
      }
      element.hidden = shownHere === 0;
      shown += shownHere;
    }
    const filtered = query !== '' || chosenGroup !== '';
    catalogue.classList.toggle('is-filtered', filtered);
    empty.hidden = shown > 0;
    count.textContent = filtered ? `${shown} of ${catalogue.dataset.total} products shown` : '';
  }

  function chooseGroup(group: string) {
    chosenGroup = group;
    for (const button of filters) {
      button.setAttribute('aria-pressed', String(button.dataset.filter === group));
    }
    update();
  }

  search.addEventListener('input', update);
  for (const button of filters) {
    button.addEventListener('click', () => chooseGroup(button.dataset.filter ?? ''));
  }

  // On phones each group is folded until its button is pressed.
  for (const button of findAll('.catalogue-more', catalogue)) {
    button.addEventListener('click', () => {
      const open = button.closest('.catalogue-group')?.classList.toggle('is-open') ?? false;
      button.setAttribute('aria-expanded', String(open));
      button.textContent = (open ? button.dataset.fewer : button.dataset.more) ?? '';
    });
  }

  return {
    products: groups.flatMap(({ items }) => items.map(({ name, path }) => ({ name, path }))),
    /** Shows the matches for a search made elsewhere on the page. */
    show(query: string) {
      search.value = query;
      chooseGroup('');
      catalogue.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
      catalogue.focus({ preventScroll: true });
    },
  };
}
