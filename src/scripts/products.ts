/** Connects the product line with its detail panel, and the full list with the search in the navigation bar. */
import { ingredientFacts } from '../lib/products';
import { startCatalogue } from './catalogue';
import { find, findAll } from './dom';
import { updateToggles } from './inquiry-bar';
import { startProductLine } from './product-line';

const bottles = findAll('.line-item');
const panel = find('#product-detail');
const detail = <T extends HTMLElement = HTMLElement>(name: string) =>
  find<T>(`[data-detail="${name}"]`, panel);
const toggle = find('[data-inquiry-toggle]', panel);

function showDetail(index: number) {
  const { name, code, path, monograph, origin } = bottles[index]?.dataset ?? {};
  if (!name || !path) return;

  detail('code').textContent = code ?? '';
  detail('name').textContent = name;
  detail<HTMLAnchorElement>('name').href = path;
  for (const { key, value, note } of ingredientFacts({ monograph, origin })) {
    const cell = find(`[data-fact="${key}"]`, panel);
    find('.fact-value', cell).textContent = value;
    find('.fact-note', cell).textContent = note;
  }
  for (const button of findAll('[data-request]', panel)) {
    const lead =
      button.dataset.request === 'sample' ? 'Request a sample of' : 'Request details for';
    button.dataset.product = name;
    button.setAttribute('aria-label', `${lead} ${name}`);
  }
  toggle.dataset.inquiryToggle = name;
  find('[data-inquiry-name]', toggle).textContent = `: ${name}`;
  updateToggles();

  // Restart the short entrance animation.
  panel.classList.remove('is-switching');
  void panel.offsetWidth;
  panel.classList.add('is-switching');
}

startProductLine(showDetail);
const catalogue = startCatalogue();
document.addEventListener('product-search', (event) => {
  event.preventDefault();
  catalogue.show((event as CustomEvent<string>).detail);
});
const query = new URLSearchParams(location.search).get('q');
if (query) catalogue.show(query);
