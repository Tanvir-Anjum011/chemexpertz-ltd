import { expect, test } from '@playwright/test';

const inquiry = { name: 'Test Person', email: 'person@example.test', product: 'Nystatin' };

for (const path of ['/', '/favicon.svg', '/does-not-exist', '/api/inquiry']) {
  test(`security headers on ${path}`, async ({ request }) => {
    const headers = (await request.get(path)).headers();
    expect(headers['content-security-policy']).toContain("default-src 'none'");
    expect(headers['content-security-policy']).not.toContain('unsafe');
    expect(headers['x-content-type-options']).toBe('nosniff');
    expect(headers['x-frame-options']).toBe('DENY');
    expect(headers['strict-transport-security']).toContain('max-age=');
    expect(headers['x-powered-by']).toBeUndefined();
  });
}

test('hidden and secret addresses do not exist', async ({ request }) => {
  const paths = ['/admin', '/.env', '/.git/config', '/server/entry.mjs', '/..%2f..%2fpackage.json'];
  for (const path of paths) {
    expect((await request.get(path)).status(), path).toBeGreaterThanOrEqual(400);
  }
});

test('forms sent from another website are refused', async ({ request, baseURL }) => {
  const send = (origin: string) =>
    request.post('/api/inquiry', {
      form: inquiry,
      headers: { origin, accept: 'application/json' },
    });
  expect((await send('https://evil.example')).status()).toBe(403);
  // From our own site it reaches the handler, which answers that email is not set up.
  expect((await send(baseURL!)).status()).toBe(503);
});

test('the server checks fields again and refuses very large requests', async ({
  request,
  baseURL,
}) => {
  const send = (form: Record<string, string>) =>
    request.post('/api/inquiry', {
      form,
      headers: { origin: baseURL!, accept: 'application/json' },
    });
  const changed = await send({ ...inquiry, email: 'nobody', product: '<script>' });
  expect(changed.status()).toBe(422);
  expect(await changed.json()).toMatchObject({ sent: false });
  expect((await send({ ...inquiry, message: 'x'.repeat(200_000) })).status()).toBe(400);
});

test('without JavaScript the form leads to an honest page', async ({ browser, baseURL }) => {
  const page = await browser.newPage({ javaScriptEnabled: false });
  await page.goto(`${baseURL}/#contact`);
  await page.locator('[name="name"]').fill('Test Person');
  await page.locator('[name="email"]').fill('person@example.test');
  await page.getByRole('button', { name: 'Send inquiry' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Message not sent');
  await page.close();
});
