/**
 * Inquiry form: lists the chosen products, shows errors next to their fields and sends the
 * inquiry. Success is shown only when the server confirms it.
 */
import { MAX_PRODUCTS } from '../lib/inquiry-options';
import { find, findAll } from './dom';
import {
  addToInquiry,
  clearInquiry,
  inquiryItems,
  onInquiryChange,
  removeFromInquiry,
  setQuantity,
} from './inquiry-list';

interface Answer {
  sent: boolean;
  message: string;
  errors?: Record<string, string>;
}

const form = find<HTMLFormElement>('#contact-form');
const panel = find('.contact-form-panel');
const status = find('#form-status');
const submit = find<HTMLButtonElement>('button[type="submit"]', form);
const list = find('#inquiry-list');
const row = find<HTMLTemplateElement>('#inquiry-row');
const product = find<HTMLSelectElement>('#inquiry-product');
const quantity = find<HTMLInputElement>('#inquiry-quantity');
const samples = find<HTMLInputElement>('[name="samples"]', form);
const message = find<HTMLTextAreaElement>('[name="message"]', form);

/** Each field that can have an error, in the order of the form. */
const fields = ['name', 'company', 'email', 'phone', 'products', 'country', 'message'];
const field = (name: string) =>
  name === 'products' ? product : find<HTMLInputElement>(`[name="${name}"]`, form);

const knownProducts = new Set([...product.options].map((option) => option.value).filter(Boolean));
let suggestedMessage = '';

/* the list of chosen products */

function createRow(name: string, amount: string) {
  const item = (row.content.cloneNode(true) as DocumentFragment).firstElementChild as HTMLElement;
  const amountField = find<HTMLInputElement>('[name="quantity"]', item);
  const remove = find('.inquiry-remove', item);
  item.dataset.product = name;
  find<HTMLInputElement>('[name="product"]', item).value = name;
  find('.inquiry-row-name', item).textContent = name;
  amountField.value = amount;
  amountField.setAttribute('aria-label', `Quantity of ${name}`);
  amountField.addEventListener('input', () => setQuantity(name, amountField.value));
  remove.setAttribute('aria-label', `Remove ${name}`);
  remove.addEventListener('click', () => {
    removeFromInquiry(name);
    product.focus();
  });
  return item;
}

/** Adds and removes only what changed, so typed quantities stay in place. */
function updateList() {
  const items = inquiryItems().filter((item) => knownProducts.has(item.name));
  const names = new Set(items.map((item) => item.name));
  const rows = findAll('li', list);
  for (const old of rows) if (!names.has(old.dataset.product ?? '')) old.remove();
  const present = new Set(rows.map((old) => old.dataset.product));
  for (const { name, quantity: amount } of items) {
    if (!present.has(name)) list.append(createRow(name, amount));
  }
}

function addChosen() {
  if (!product.value) {
    product.focus();
    return;
  }
  if (!addToInquiry(product.value, quantity.value)) {
    showErrors({ products: `Please choose up to ${MAX_PRODUCTS} products.` });
    return;
  }
  product.value = '';
  quantity.value = '';
  product.focus();
}

/* requests that start elsewhere on the site */

function suggestMessage(text: string) {
  if (message.value.trim() && message.value !== suggestedMessage) return;
  suggestedMessage = text;
  message.value = text;
}

/** Prepares the form for a button such as "Request a sample", without touching typed text. */
function prepare(request: string | undefined, productName: string | undefined) {
  if (productName && knownProducts.has(productName)) addToInquiry(productName);
  if (request === 'sample') samples.checked = true;
  if (request === 'details') suggestMessage('Please share specifications and availability.');
  if (request === 'search') {
    const searched = find<HTMLInputElement>('#catalogue-search').value.trim();
    if (searched) suggestMessage(`I am looking for: ${searched}`);
  }
  panel.classList.remove('is-highlighted');
  void panel.offsetWidth;
  panel.classList.add('is-highlighted');
}

/* checking and sending */

function showErrors(errors: Record<string, string>) {
  for (const name of fields) {
    const text = errors[name] ?? '';
    find(`#error-${name}`, form).textContent = text;
    if (text) field(name).setAttribute('aria-invalid', 'true');
    else field(name).removeAttribute('aria-invalid');
  }
  const first = fields.find((name) => errors[name]);
  if (first) field(first).focus();
}

function showStatus(text: string, isError: boolean) {
  status.classList.toggle('is-error', isError);
  status.textContent = text;
}

/** Quick checks for the visitor's benefit. The server checks everything again. */
function check(): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!field('name').value.trim()) errors['name'] = 'Please add your name.';
  if (!field('email').value.trim() || !field('email').validity.valid) {
    errors['email'] = 'Please add a valid email address.';
  }
  return errors;
}

async function send() {
  const response = await fetch(form.action, {
    method: 'POST',
    headers: { Accept: 'application/json' },
    body: new FormData(form),
  });
  return (await response.json()) as Answer;
}

form.noValidate = true;
form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (submit.getAttribute('aria-disabled') === 'true') return;

  const errors = check();
  showErrors(errors);
  if (Object.keys(errors).length > 0) {
    showStatus(Object.values(errors).join(' '), true);
    return;
  }

  submit.setAttribute('aria-disabled', 'true');
  form.classList.remove('is-sent');
  form.classList.add('is-sending');
  showStatus('Sending your inquiry…', false);
  try {
    const answer = await send();
    showErrors(answer.errors ?? {});
    showStatus(answer.message, !answer.sent);
    if (answer.sent) {
      form.classList.add('is-sent');
      form.reset();
      clearInquiry();
    }
  } catch {
    showStatus(
      'We could not confirm that your inquiry was sent. Please check your connection and try again.',
      true,
    );
  } finally {
    submit.removeAttribute('aria-disabled');
    form.classList.remove('is-sending');
  }
});

form.addEventListener('input', (event) => {
  const changed = event.target as HTMLInputElement;
  if (changed.getAttribute('aria-invalid') !== 'true') return;
  changed.removeAttribute('aria-invalid');
  const name = changed.id === product.id ? 'products' : changed.name;
  find(`#error-${name}`, form).textContent = '';
});

find('#inquiry-add').addEventListener('click', addChosen);
document.addEventListener('click', (event) => {
  const link = (event.target as Element).closest<HTMLElement>('[data-request]');
  if (link) prepare(link.dataset.request, link.dataset.product);
});
onInquiryChange(updateList);
updateList();

// Product pages link here with the product in the address. Clean the address afterwards, so
// reloading the page does not add a removed product again.
const query = new URLSearchParams(location.search);
if (query.has('request')) {
  prepare(query.get('request') ?? undefined, query.get('product') ?? undefined);
  history.replaceState(null, '', location.pathname + location.hash);
}
