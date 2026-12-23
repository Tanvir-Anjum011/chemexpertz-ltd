import { describe, expect, it, vi } from 'vitest';
import { buildEmail, sendInquiryEmail } from '../../src/server/inquiry/email';
import {
  handleInquiry,
  TRAP_FIELD,
  type InquiryDependencies,
} from '../../src/server/inquiry/handle';
import { isWithinLimits, visitorKey } from '../../src/server/inquiry/limits';
import { readForm } from '../../src/server/inquiry/read-form';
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
    allow: async () => true,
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
    const allow = vi.fn(async () => false);
    const deps = dependencies({ allow, clientAddress: '2001:db8:1:2:3:4:5:6' });
    expect(await handleInquiry(formWith(), deps)).toMatchObject({ status: 429, sent: false });
    expect(allow).toHaveBeenCalledWith('2001:db8:1:2');
    expect(deps.send).not.toHaveBeenCalled();
  });

  it('sends nothing and says so when the counter does not answer', async () => {
    const deps = dependencies({ allow: () => Promise.reject(new Error('Counter is away')) });
    expect(await handleInquiry(formWith(), deps)).toMatchObject({ status: 502, sent: false });
    expect(deps.send).not.toHaveBeenCalled();
  });
});

describe('limits', () => {
  const minutes = 60_000;
  const past = (count: number, visitor: string, at: number) =>
    Array.from({ length: count }, () => ({ visitor, at }));

  it('accepts five inquiries of one visitor in ten minutes, and others all the while', () => {
    expect(isWithinLimits(past(4, 'a', 0), 'a', 1)).toBe(true);
    expect(isWithinLimits(past(5, 'a', 0), 'a', 1)).toBe(false);
    expect(isWithinLimits(past(5, 'a', 0), 'b', 1)).toBe(true);
    expect(isWithinLimits(past(5, 'a', 0), 'a', 10 * minutes)).toBe(true);
  });

  it('accepts sixty inquiries in an hour from everyone together', () => {
    const many = Array.from({ length: 60 }, (_, index) => ({ visitor: `v${index}`, at: 0 }));
    expect(isWithinLimits(many.slice(1), 'new', 1)).toBe(true);
    expect(isWithinLimits(many, 'new', 59 * minutes)).toBe(false);
    expect(isWithinLimits(many, 'new', 60 * minutes)).toBe(true);
  });

  it.each([
    ['203.0.113.7', '203.0.113.7'],
    ['::ffff:203.0.113.7', '203.0.113.7'],
    ['2001:db8:0:12::1', '2001:db8:0:12'],
    ['2001:0DB8:0000:0012:aaaa:bbbb:cccc:dddd', '2001:db8:0:12'],
    ['2001:db8::1', '2001:db8:0:0'],
    ['::1', '0:0:0:0'],
  ])('counts %s as %s', (address, key) => expect(visitorKey(address)).toBe(key));
});

describe('reading the form', () => {
  const post = (body: BodyInit, type?: string) =>
    new Request('https://example.test', {
      method: 'POST',
      body,
      ...(type ? { headers: { 'Content-Type': type } } : {}),
    });

  it('reads a normal form', async () => {
    const form = await readForm(post(new URLSearchParams({ name: 'Test Person' })));
    expect(form?.get('name')).toBe('Test Person');
  });

  it('refuses a form that is too large, also when the sender hides its size', async () => {
    const part = new TextEncoder().encode('name=' + 'x'.repeat(20_000));
    let parts = 0;
    const endless = new ReadableStream({
      pull: (stream) => {
        parts += 1;
        stream.enqueue(part);
      },
    });
    const request = new Request('https://example.test', {
      method: 'POST',
      body: endless,
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      duplex: 'half',
    } as RequestInit);
    expect(await readForm(request)).toBeUndefined();
    expect(parts).toBeLessThan(10);
    expect(await readForm(post(new URLSearchParams({ a: 'x'.repeat(70_000) })))).toBeUndefined();
  });

  it.each([
    ['{"name":"x"}', 'application/json'],
    ['--x\r\nbroken', 'multipart/form-data; boundary=x'],
    ['no boundary', 'multipart/form-data'],
  ])('refuses %s', async (body, type) => expect(await readForm(post(body, type))).toBeUndefined());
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
