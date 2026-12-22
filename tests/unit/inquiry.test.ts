import { describe, expect, it, vi } from 'vitest';
import { buildEmail, sendInquiryEmail } from '../../src/server/inquiry/email';
import {
  handleInquiry,
  TRAP_FIELD,
  type InquiryDependencies,
} from '../../src/server/inquiry/handle';
import { RateLimiter } from '../../src/server/inquiry/rate-limit';
import { validateInquiry } from '../../src/server/inquiry/validate';

const PRODUCTS = ['Nystatin', 'Milk Fat'];
const settings = { apiKey: 'test-key', from: 'site@example.test', to: 'office@example.test' };

type Line = [product: string, quantity: string];

/** Adds the product lines the way the browser sends them: one pair of fields for each. */
function withProducts(form: FormData, lines: Line[]) {
  form.delete('product');
  form.delete('quantity');
  for (const [product, quantity] of lines) {
    form.append('product', product);
    form.append('quantity', quantity);
  }
  return form;
}

function formWith(changes: Record<string, string> = {}) {
  const form = new FormData();
  const values = {
    name: 'Test Person',
    company: 'Test Company',
    email: 'person@example.test',
    product: 'Nystatin',
    message: 'First line\nSecond line',
    ...changes,
  };
  for (const [name, value] of Object.entries(values)) form.set(name, value);
  return form;
}

function dependencies(changes: Partial<InquiryDependencies> = {}): InquiryDependencies {
  return {
    clientAddress: '192.0.2.1',
    productNames: PRODUCTS,
    contactEmail: 'office@example.test',
    send: vi.fn(async () => undefined),
    perVisitor: new RateLimiter(2, 1000),
    overall: new RateLimiter(100, 1000),
    logError: vi.fn(),
    ...changes,
  };
}

describe('validation', () => {
  it('accepts a normal inquiry and keeps line breaks in the message', () => {
    const result = validateInquiry(formWith(), PRODUCTS);
    expect(result).toMatchObject({ ok: true, inquiry: { message: 'First line\nSecond line' } });
  });

  it('needs a name and a real email address', () => {
    const result = validateInquiry(formWith({ name: '  ', email: 'nobody' }), PRODUCTS);
    expect(result).toMatchObject({
      ok: false,
      errors: { name: 'Please add your name.', email: 'Please add a valid email address.' },
    });
  });

  it('rejects a product that is not in the list', () => {
    const lines: Line[] = [
      ['Nystatin', ''],
      ['Something else', ''],
    ];
    const result = validateInquiry(withProducts(formWith(), lines), PRODUCTS);
    expect(result).toMatchObject({ ok: false, errors: { products: expect.any(String) } });
  });

  it('keeps each quantity with its product, drops empty lines and joins repeats', () => {
    const lines: Line[] = [
      ['', ''],
      ['Milk Fat', '2 tonnes'],
      ['Nystatin', ''],
      ['Nystatin', '25 kg'],
    ];
    expect(validateInquiry(withProducts(formWith(), lines), PRODUCTS)).toMatchObject({
      ok: true,
      inquiry: {
        products: [
          { name: 'Milk Fat', quantity: '2 tonnes' },
          { name: 'Nystatin', quantity: '25 kg' },
        ],
      },
    });
  });

  it('allows no product, and calls a quantity without a product "Other"', () => {
    expect(validateInquiry(withProducts(formWith(), [['', '']]), PRODUCTS)).toMatchObject({
      inquiry: { products: [] },
    });
    expect(validateInquiry(withProducts(formWith(), [['', '5 kg']]), PRODUCTS)).toMatchObject({
      inquiry: { products: [{ name: 'Other', quantity: '5 kg' }] },
    });
  });

  it('limits the number of products', () => {
    const names = Array.from({ length: 21 }, (_, index) => `Product ${index}`);
    const form = withProducts(
      formWith(),
      names.map((name): Line => [name, '']),
    );
    expect(validateInquiry(form, names)).toMatchObject({
      ok: false,
      errors: { products: 'Please choose up to 20 products.' },
    });
  });

  it.each(['+880 1711 267758', '(02) 9876-5432', '', '01711267758'])(
    'accepts phone "%s"',
    (phone) => expect(validateInquiry(formWith({ phone }), PRODUCTS).ok).toBe(true),
  );

  it.each(['call me', '12', '<b>123456</b>'])('rejects phone "%s"', (phone) =>
    expect(validateInquiry(formWith({ phone }), PRODUCTS)).toMatchObject({
      errors: { phone: 'Please check the phone number.' },
    }),
  );

  it.each([
    ['name', 101],
    ['company', 151],
    ['message', 3001],
    ['quantity', 61],
    ['country', 81],
  ])('rejects a %s that is too long', (field, length) => {
    const result = validateInquiry(formWith({ [field]: 'x'.repeat(length) }), PRODUCTS);
    expect(result.ok).toBe(false);
  });

  it('removes invisible marks but keeps the joiners that Bangla spelling needs', () => {
    const bangla = 'র\u200D্যাব ক্\u200Cষ'; // with both kinds of joiner
    const result = validateInquiry(
      formWith({ name: `${bangla}\u202E`, message: `${bangla}\u202E\u0007\n২৫ কেজি` }),
      PRODUCTS,
    );
    expect(result).toMatchObject({
      ok: true,
      inquiry: { name: bangla, message: `${bangla}\n২৫ কেজি` },
    });
  });

  it('turns line breaks in the name into spaces, so no email header can be added', () => {
    const result = validateInquiry(formWith({ name: 'Eve\r\nBcc: all@example.test' }), PRODUCTS);
    expect(result).toMatchObject({ ok: true, inquiry: { name: 'Eve Bcc: all@example.test' } });
  });

  it('ignores a file sent in place of text', () => {
    const form = formWith();
    form.set('name', new File(['x'], 'x.exe'));
    expect(validateInquiry(form, PRODUCTS).ok).toBe(false);
  });
});

describe('handling', () => {
  it('reports success only after the email was accepted', async () => {
    const deps = dependencies();
    expect(await handleInquiry(formWith(), deps)).toMatchObject({ status: 200, sent: true });
    expect(deps.send).toHaveBeenCalledOnce();
  });

  it('never claims success when sending fails, and keeps personal details out of the log', async () => {
    const logError = vi.fn();
    const send = vi.fn(async () => Promise.reject(new Error('Email service answered 500')));
    const result = await handleInquiry(formWith(), dependencies({ send, logError }));
    expect(result).toMatchObject({ status: 502, sent: false });
    expect(JSON.stringify(logError.mock.calls)).not.toContain('example.test');
  });

  it('is honest when the email service is not set up', async () => {
    const result = await handleInquiry(formWith(), dependencies({ send: undefined }));
    expect(result).toMatchObject({ status: 503, sent: false });
  });

  it('sends nothing when a bot fills in the hidden field', async () => {
    const deps = dependencies();
    const result = await handleInquiry(formWith({ [TRAP_FIELD]: '123' }), deps);
    expect(result).toMatchObject({ status: 400, sent: false });
    expect(deps.send).not.toHaveBeenCalled();
  });

  it('stops a visitor who sends too many messages', async () => {
    const deps = dependencies();
    await handleInquiry(formWith(), deps);
    await handleInquiry(formWith(), deps);
    expect(await handleInquiry(formWith(), deps)).toMatchObject({ status: 429, sent: false });
    expect(deps.send).toHaveBeenCalledTimes(2);
  });
});

describe('rate limiter', () => {
  it('counts each key alone and forgets old attempts', () => {
    const limiter = new RateLimiter(1, 1000);
    expect(limiter.allow('a', 0)).toBe(true);
    expect(limiter.allow('a', 500)).toBe(false);
    expect(limiter.allow('b', 500)).toBe(true);
    expect(limiter.allow('a', 1000)).toBe(true);
  });

  it('refuses new keys when its memory is full, then recovers', () => {
    const limiter = new RateLimiter(1, 1000, 1);
    expect(limiter.allow('a', 0)).toBe(true);
    expect(limiter.allow('b', 10)).toBe(false);
    expect(limiter.allow('b', 1000)).toBe(true);
  });
});

describe('email', () => {
  const inquiry = {
    name: 'Test Person',
    company: '',
    email: 'person@example.test',
    phone: '+880 1711 000000',
    products: [
      { name: 'Nystatin', quantity: '25 kg' },
      { name: 'Milk Fat', quantity: '' },
    ],
    samples: true,
    country: 'Bangladesh',
    message: '<script>alert(1)</script>',
  };

  it('lists every detail needed for a quotation', () => {
    const { subject, text } = buildEmail(inquiry, settings);
    expect(subject).toBe('Website inquiry: Nystatin and 1 more (Test Person)');
    expect(text).toContain('- Nystatin: 25 kg');
    expect(text).toContain('- Milk Fat: quantity not given');
    expect(text).toContain('Samples requested: Yes');
    expect(text).toContain('Destination country: Bangladesh');
    expect(buildEmail({ ...inquiry, products: [] }, settings).subject).toContain('General inquiry');
  });

  it('is plain text and answers go to the visitor', () => {
    const email = buildEmail(inquiry, settings);
    expect(email).toMatchObject({ to: ['office@example.test'], reply_to: 'person@example.test' });
    expect(email).not.toHaveProperty('html');
  });

  it('needs a confirmation from the email service', async () => {
    const answer = (body: object, status = 200) =>
      vi.fn(async () => Response.json(body, { status })) as unknown as typeof fetch;
    await expect(
      sendInquiryEmail(inquiry, settings, answer({ id: 'abc' })),
    ).resolves.toBeUndefined();
    await expect(sendInquiryEmail(inquiry, settings, answer({}))).rejects.toThrow('confirm');
    await expect(sendInquiryEmail(inquiry, settings, answer({}, 401))).rejects.toThrow('401');
  });
});
