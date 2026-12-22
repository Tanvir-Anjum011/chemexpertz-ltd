/**
 * Contact form: fills in the chosen product, shows errors next to their fields and sends the
 * inquiry. Success is shown only when the server confirms it.
 */
import { find } from './dom';

interface Answer {
  sent: boolean;
  message: string;
  errors?: Record<string, string>;
}

const form = find<HTMLFormElement>('#contact-form');
const panel = find('.contact-form-panel');
const status = find('#form-status');
const submit = find<HTMLButtonElement>('button[type="submit"]', form);
const product = find<HTMLSelectElement>('[name="product"]', form);
const message = find<HTMLTextAreaElement>('[name="message"]', form);
const fields = ['name', 'company', 'email', 'product', 'message'];
const field = (name: string) => find<HTMLInputElement>(`[name="${name}"]`, form);

let suggestedMessage = '';

/** Selects a product and suggests a message, without touching anything the visitor typed. */
function fillIn(productName: string, request: string | undefined) {
  const known = [...product.options].some((option) => option.value === productName);
  if (!known) return;
  product.value = productName;
  if (!message.value.trim() || message.value === suggestedMessage) {
    suggestedMessage =
      request === 'sample'
        ? `I'd like to request a sample of ${productName}.`
        : `Please share specifications and availability for ${productName}.`;
    message.value = suggestedMessage;
  }
  panel.classList.remove('is-highlighted');
  void panel.offsetWidth;
  panel.classList.add('is-highlighted');
}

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
  showStatus('Sending your message…', false);
  try {
    const answer = await send();
    showErrors(answer.errors ?? {});
    showStatus(answer.message, !answer.sent);
    if (answer.sent) form.reset();
  } catch {
    showStatus(
      'We could not confirm that your message was sent. Please check your connection and try again.',
      true,
    );
  } finally {
    submit.removeAttribute('aria-disabled');
  }
});

form.addEventListener('input', (event) => {
  const changed = event.target as HTMLInputElement;
  if (changed.getAttribute('aria-invalid') !== 'true') return;
  changed.removeAttribute('aria-invalid');
  find(`#error-${changed.name}`, form).textContent = '';
});

document.addEventListener('click', (event) => {
  const link = (event.target as Element).closest<HTMLElement>('[data-request]');
  if (link?.dataset.product) fillIn(link.dataset.product, link.dataset.request);
});

// Product pages link here with the product in the address.
const query = new URLSearchParams(location.search);
const requested = query.get('product');
if (requested) fillIn(requested, query.get('request') ?? undefined);
