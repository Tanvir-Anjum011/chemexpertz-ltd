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
    const result = validateInquiry(formWith({ product: 'Something else' }), PRODUCTS);
    expect(result).toMatchObject({ ok: false, errors: { product: expect.any(String) } });
  });

  it.each([
    ['name', 101],
    ['company', 151],
    ['message', 3001],
  ])('rejects a %s that is too long', (field, length) => {
    const result = validateInquiry(formWith({ [field]: 'x'.repeat(length) }), PRODUCTS);
    expect(result.ok).toBe(false);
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
    product: 'Nystatin',
    message: '<script>alert(1)</script>',
  };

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
