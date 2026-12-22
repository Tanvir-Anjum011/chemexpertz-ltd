/** Search and group filters of the full product list. */
import { find, findAll } from './dom';

export function startCatalogue(onPick: (index: number) => void) {
  const catalogue = find('#catalogue');
  const search = find<HTMLInputElement>('#catalogue-search');
  const more = find('#catalogue-more');
  const empty = find('.catalogue-empty', catalogue);
  const count = find('#catalogue-count');
  const filters = findAll('[data-filter]', catalogue);
  const groups = findAll('[data-group]', catalogue).map((element) => ({
    element,
    items: findAll('li', element).map((item) => ({
      item,
      name: find('.item-name', item).textContent.trim().toLowerCase(),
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
        item.hidden = !groupMatches || !name.includes(query);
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

  search.addEventListener('input', update);
  for (const button of filters) {
    button.addEventListener('click', () => {
      chosenGroup = button.dataset.filter ?? '';
      for (const other of filters) other.setAttribute('aria-pressed', String(other === button));
      update();
    });
  }

  // Phones show the first twelve ingredients until this button is pressed.
  more.addEventListener('click', () => {
    const open = catalogue.classList.toggle('is-open');
    more.setAttribute('aria-expanded', String(open));
    more.textContent = (open ? more.dataset.fewer : more.dataset.more) ?? '';
  });

  const ingredients = findAll('#ingredient-list .catalogue-item');
  ingredients.forEach((link, index) => {
    link.addEventListener('click', (event) => {
      // Opening in a new tab still goes to the product's own page.
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      onPick(index);
    });
  });
}
