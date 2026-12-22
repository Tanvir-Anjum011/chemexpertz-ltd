/** Connects the product line, the detail panel and the full list. */
import { startCatalogue } from './catalogue';
import { NOT_STATED } from '../lib/products';
import { find, findAll } from './dom';
import { startProductLine } from './product-line';

const items = findAll<HTMLAnchorElement>('#ingredient-list .catalogue-item');
const panel = find('#product-detail');
const detail = (name: string) => find(`[data-detail="${name}"]`, panel);

function showDetail(index: number) {
  const item = items[index];
  if (!item) return;
  const { name = '', code = '', monograph, origin } = item.dataset;

  detail('code').textContent = code;
  detail('name').textContent = name;
  (detail('name') as HTMLAnchorElement).href = item.href;
  detail('monograph').textContent = monograph ?? NOT_STATED;
  detail('origin').textContent = origin ?? NOT_STATED;
  for (const button of findAll('[data-request]', panel)) {
    const lead =
      button.dataset.request === 'sample' ? 'Request a sample of' : 'Request details for';
    button.dataset.product = name;
    button.setAttribute('aria-label', `${lead} ${name}`);
  }
  for (const other of items) other.removeAttribute('aria-current');
  item.setAttribute('aria-current', 'true');

  // Restart the short entrance animation.
  panel.classList.remove('is-switching');
  void panel.offsetWidth;
  panel.classList.add('is-switching');
}

const line = startProductLine(showDetail);
startCatalogue((index) => {
  line.select(index);
  line.reveal();
});
