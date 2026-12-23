import { expect, test, type Page } from '@playwright/test';

test('the phone menu opens, closes with Escape and leads to a section', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto('/');
  const menu = page.locator('#nav-menu');
  await menu.click();
  await expect(page.locator('#nav-links')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#nav-links')).toBeHidden();
  await expect(menu).toBeFocused();
  await menu.click();
  await page.locator('#nav-links').getByRole('link', { name: 'Services' }).click();
  await expect(page.locator('#nav-links')).toBeHidden();
  await expect(page).toHaveURL(/#services$/);
});

test('search and filters narrow the product list', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('searchbox', { name: 'Search products' }).fill('omeprazole');
  await expect(page.locator('#catalogue-count')).toHaveText('2 of 88 products shown');
  await page.getByRole('searchbox').fill('no such product');
  await expect(page.locator('.catalogue-empty')).toBeVisible();
  await page.getByRole('searchbox').fill('');
  await page.getByRole('button', { name: 'Dairy' }).click();
  await expect(page.locator('#catalogue-count')).toHaveText('7 of 88 products shown');
});

test('the search in the bar opens, suggests products and leads to their page', async ({ page }) => {
  await page.goto('/');
  const toggle = page.locator('.nav-search-toggle');
  const search = page.getByRole('combobox', { name: 'Find a product by name' });
  await expect(search).toBeHidden();
  await toggle.click();
  await expect(search).toBeFocused();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await search.fill('ome');
  const options = page.locator('#product-suggestions').getByRole('option');
  await expect(options).toHaveText([/^Omeprazole Sodium Sterile/, /^Esomeprazole Sodium Sterile/]);
  await page.keyboard.press('ArrowDown');
  await expect(options.first()).toHaveAttribute('aria-selected', 'true');

  // Escape closes the suggestions first, then the field, and gives the focus back.
  await page.keyboard.press('Escape');
  await expect(options).toHaveCount(0);
  await expect(search).toHaveValue('ome');
  await page.keyboard.press('Escape');
  await expect(search).toBeHidden();
  await expect(toggle).toBeFocused();

  await page.keyboard.press('Enter');
  await expect(search).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/products\/(es)?omeprazole-sodium-sterile$/);
});

test('the search shows all matches in the full list, from the home page and from any other', async ({
  page,
}) => {
  await page.goto('/');
  await page.locator('.nav-search-toggle').click();
  await page.getByRole('combobox', { name: 'Find a product by name' }).fill('milk');
  await page.locator('.nav-search-toggle').click();
  await expect(page.locator('#catalogue-count')).toHaveText('3 of 88 products shown');
  await expect(page.locator('#catalogue')).toBeInViewport();

  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto('/products/nystatin');
  await page.locator('.nav-search-toggle').click();
  await page.getByRole('combobox', { name: 'Find a product by name' }).fill('sodium s');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/\?q=sodium\+s#catalogue$/);
  await expect(page.locator('#catalogue-count')).toContainText('of 88 products shown');
});

test('pressing outside closes the search, and it works without its list of names', async ({
  page,
}) => {
  await page.route('**/products.json', (route) => route.abort());
  await page.goto('/');
  await page.locator('.nav-search-toggle').click();
  const search = page.getByRole('combobox', { name: 'Find a product by name' });
  await search.fill('cheese');
  await expect(page.locator('#product-suggestions')).toBeHidden();
  await page.mouse.click(300, 500);
  await expect(search).toBeHidden();
  await page.locator('.nav-search-toggle').click();
  await page.keyboard.press('Enter');
  await expect(page.locator('#catalogue-count')).toHaveText('1 of 88 products shown');
});

test('every product name opens its own page', async ({ page, request }) => {
  await page.goto('/');
  const links = await page
    .locator('.item-link')
    .evaluateAll((items) => items.map((item) => (item as HTMLAnchorElement).pathname));
  expect(new Set(links).size).toBe(88);
  const answers = await Promise.all(links.map(async (link) => (await request.get(link)).status()));
  expect(answers.filter((status) => status !== 200)).toEqual([]);
  await page.locator('.item-link', { hasText: 'Milk Fat' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Milk Fat');
});

test('several products travel to the form and are sent in one inquiry', async ({ page }) => {
  await page.goto('/');
  const list = page.locator('#catalogue');
  await list.getByRole('button', { name: 'Add to inquiry : Nystatin' }).click();
  await list.getByRole('button', { name: 'Add to inquiry : Milk Fat' }).click();
  const bar = page.locator('#inquiry-bar');
  await expect(bar).toContainText('2 products in your inquiry');

  // The list survives a visit to another page.
  await page.goto('/products/cabergolin');
  await page.getByRole('button', { name: 'Add to inquiry' }).click();
  await expect(bar).toContainText('3 products in your inquiry');
  await bar.getByRole('link', { name: 'Send inquiry' }).click();

  await page.getByLabel('Quantity of Nystatin').fill('25 kg');
  await page.getByRole('button', { name: 'Remove Milk Fat' }).click();
  await page.locator('#inquiry-product').selectOption('Cheeses');
  await page.locator('#inquiry-quantity').fill('2 tonnes');
  await expect(bar).toBeHidden(); // it never covers the form

  let sent = '';
  await page.route('**/api/inquiry', (route) => {
    sent = route.request().postData() ?? '';
    return route.fulfill({ json: { sent: true, message: 'Thank you.' } });
  });
  await page.locator('[name="name"]').fill('Test Person');
  await page.locator('[name="email"]').fill('person@example.test');
  await page.getByRole('button', { name: 'Send inquiry' }).click();
  await expect(page.locator('#form-status')).toHaveText('Thank you.');
  const values = (field: string) =>
    [...sent.matchAll(new RegExp(`name="${field}"\r\n\r\n(.*?)\r\n`, 'g'))].map(
      ([, value]) => value,
    );
  expect(values('product')).toEqual(['Nystatin', 'Cabergolin', 'Cheeses']);
  expect(values('quantity')).toEqual(['25 kg', '', '2 tonnes']);
  await expect(page.locator('#inquiry-list li')).toHaveCount(0);
});

test('phones get folded groups and a bar for calling and asking', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto('/');
  const bar = page.locator('#inquiry-bar');
  await expect(bar).toBeHidden();
  const dairy = page.locator('[data-group="dairy"]');
  await dairy.scrollIntoViewIfNeeded();
  await expect(bar.getByRole('link', { name: 'Call +880 1711 267758' })).toBeVisible();
  await expect(dairy.getByRole('link', { name: 'Milk Fat' })).toBeHidden();
  await dairy.getByRole('button', { name: 'Show all 7 products' }).click();
  await expect(dairy.getByRole('link', { name: 'Milk Fat' })).toBeVisible();
  await bar.getByRole('link', { name: 'Send inquiry' }).click();
  await expect(page.locator('[name="name"]')).toBeInViewport();
  await expect(bar).toBeHidden();
});

test('arrow keys move along the product line', async ({ page }) => {
  await page.goto('/');
  await page.locator('.line-item[aria-pressed="true"]').focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#product-detail')).toContainText('Amoxicillin Sodium Sterile');
});

test('requesting a sample prepares the form', async ({ page }) => {
  await page.goto('/products/nystatin');
  await page.getByRole('link', { name: 'Request a sample' }).click();
  await expect(page.locator('#inquiry-list')).toContainText('Nystatin');
  await expect(page.locator('[name="samples"]')).toBeChecked();
  // Removing it and reloading does not bring it back.
  await page.getByRole('button', { name: 'Remove Nystatin' }).click();
  await page.reload();
  await expect(page.locator('#inquiry-list li')).toHaveCount(0);
});

test.describe('contact form', () => {
  const fill = async (page: Page) => {
    await page.locator('[name="name"]').fill('Test Person');
    await page.locator('[name="email"]').fill('person@example.test');
  };
  const submit = (page: Page) => page.getByRole('button', { name: 'Send inquiry' }).click();

  test('shows what is missing', async ({ page }) => {
    await page.goto('/#contact');
    await submit(page);
    await expect(page.locator('#error-name')).toHaveText('Please add your name.');
    await expect(page.locator('#error-email')).toHaveText('Please add a valid email address.');
    await expect(page.locator('[name="name"]')).toBeFocused();
  });

  test('never claims success while email is not set up', async ({ page }) => {
    await page.goto('/#contact');
    await fill(page);
    await submit(page);
    await expect(page.locator('#form-status')).toContainText('nothing was sent');
    await expect(page.locator('[name="name"]')).toHaveValue('Test Person');
  });

  test('shows the server’s confirmation', async ({ page }) => {
    await page.route('**/api/inquiry', (route) =>
      route.fulfill({ json: { sent: true, message: 'Thank you, Test Person.' } }),
    );
    await page.goto('/#contact');
    await fill(page);
    await submit(page);
    await expect(page.locator('#form-status')).toHaveText('Thank you, Test Person.');
    await expect(page.locator('[name="name"]')).toHaveValue('');
  });

  test('says so when the connection fails', async ({ page }) => {
    await page.route('**/api/inquiry', (route) => route.abort());
    await page.goto('/#contact');
    await fill(page);
    await submit(page);
    await expect(page.locator('#form-status')).toContainText('could not confirm');
  });
});

test('every link and file on every page exists, without a detour', async ({ request, baseURL }) => {
  const sitemap = await (await request.get('/sitemap-0.xml')).text();
  const pages = [...sitemap.matchAll(/<loc>https:\/\/[^/]+([^<]*)/g)].map(
    ([, path]) => path || '/',
  );
  expect(pages.length).toBeGreaterThan(80);
  const found = new Set<string>(['/sitemap-index.xml', '/robots.txt', '/products.json']);
  for (const page of [...pages, '/inquiry/sent', '/inquiry/not-sent']) {
    const answer = await request.get(page, { maxRedirects: 0 });
    expect(answer.status(), page).toBe(200);
    const html = await answer.text();
    for (const [, address = ''] of html.matchAll(/\s(?:href|src|poster)="([^"#]+)/g)) {
      if (address.startsWith('/')) found.add(address.split(/[?#]/)[0]!);
    }
    for (const [, set = ''] of html.matchAll(/\ssrcset="([^"]+)"/g)) {
      for (const picture of set.split(',')) found.add(picture.trim().split(' ')[0]!);
    }
    const official = /rel="canonical" href="https:\/\/[^/]+([^"]*)"/.exec(html)?.[1];
    if (official !== undefined) expect(official || '/', `official address of ${page}`).toBe(page);
  }
  expect(found.size).toBeGreaterThan(150);
  const broken = await Promise.all(
    [...found].map(async (address) => {
      const answer = await request.get(new URL(address, baseURL).href, { maxRedirects: 0 });
      return answer.status() === 200 ? [] : [`${answer.status()} ${address}`];
    }),
  );
  expect(broken.flat()).toEqual([]);
});

for (const [device, width, height] of [
  ['phone', 390, 844],
  ['computer', 1440, 800],
] as const) {
  test(`every button on a ${device} can be pressed without an error`, async ({ page }) => {
    const problems: string[] = [];
    page.on('pageerror', (error) => problems.push(error.message));
    page.on('console', (message) => {
      // Firefox reports that it leaves out the change between pages while its window is hidden.
      if (message.type() === 'error' && !/Skipped ViewTransition/.test(message.text())) {
        problems.push(message.text());
      }
    });
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.setViewportSize({ width, height });
    let pressed = 0;
    for (const path of ['/', '/products/nystatin', '/products/milk-fat', '/inquiry/not-sent']) {
      await page.goto(path);
      pressed += await page.evaluate(async () => {
        const wait = (time: number) => new Promise((resolve) => setTimeout(resolve, time));
        let count = 0;
        for (const button of document.querySelectorAll('button')) {
          if (!button.checkVisibility() || button.disabled) continue;
          button.click();
          count += 1;
          await wait(15);
        }
        await wait(300);
        return count;
      });
      await expect(page.locator('main')).toBeVisible();
    }
    expect(pressed).toBeGreaterThan(40);
    expect(problems).toEqual([]);
  });
}
