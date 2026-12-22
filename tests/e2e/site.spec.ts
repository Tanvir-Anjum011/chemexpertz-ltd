import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const WIDTHS = [320, 375, 430, 768, 1024, 1280, 1440];
const PAGES = [
  '/',
  '/products/nystatin',
  '/products/milk-fat',
  '/does-not-exist',
  '/inquiry/not-sent',
];

/** Collects script errors and anything the security policy blocks. */
function collectProblems(page: Page) {
  const problems: string[] = [];
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('console', (message) => {
    if (message.type() !== 'error') return;
    // The browser logs the expected 404 of the "not found" page itself.
    if (message.text().includes('status of 404')) return;
    problems.push(message.text());
  });
  return problems;
}

async function scrollThrough(page: Page) {
  await page.evaluate(async () => {
    for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight / 2) {
      scrollTo({ top: y, behavior: 'instant' });
      await new Promise((resolve) => setTimeout(resolve, 60));
    }
  });
}

for (const width of WIDTHS) {
  test(`no sideways scrolling at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    for (const path of PAGES) {
      await page.goto(path);
      const overflow = await page.evaluate(() => {
        const wide = document.documentElement.scrollWidth - document.documentElement.clientWidth;
        scrollTo(500, 0);
        return { wide, moved: scrollX };
      });
      expect(overflow, path).toEqual({ wide: 0, moved: 0 });
    }
  });
}

for (const path of PAGES) {
  test(`no errors, blocked files or outside requests on ${path}`, async ({ page, baseURL }) => {
    const problems = collectProblems(page);
    const outside: string[] = [];
    page.on('request', (request) => {
      if (!request.url().startsWith(baseURL!)) outside.push(request.url());
    });
    await page.goto(path);
    await scrollThrough(page);
    expect(problems).toEqual([]);
    expect(outside).toEqual([]);
  });

  for (const width of [375, 1280]) {
    test(`accessible (WCAG 2.2 AA rules) at ${width}px on ${path}`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.setViewportSize({ width, height: 800 });
      await page.goto(path);
      const { violations } = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();
      const summary = violations.map(({ id, nodes }) => ({
        id,
        where: nodes.map((node) => node.target.join(' ')).slice(0, 5),
      }));
      expect(summary).toEqual([]);
      await expect(page.locator('h1')).toHaveCount(1);
    });
  }
}

test('the headline fills two lines at every width', async ({ page }) => {
  await page.goto('/');
  for (const width of [...WIDTHS, 1920]) {
    await page.setViewportSize({ width, height: 800 });
    const lines = await page.evaluate(() => {
      const heading = document.querySelector('h1')!;
      const room = heading.clientWidth;
      return [...heading.children].map((line) => {
        const range = document.createRange();
        range.selectNodeContents(line);
        return {
          rows: range.getClientRects().length,
          fits: range.getBoundingClientRect().width <= room,
        };
      });
    });
    expect(lines, `${width}px`).toEqual([
      { rows: 1, fits: true },
      { rows: 1, fits: true },
    ]);
  }
});

test('the world map moves from country to country and can be paused', async ({ page }) => {
  await page.goto('/');
  const map = page.locator('#world-map');
  const active = map.locator('li.is-active');
  await map.scrollIntoViewIfNeeded();
  await expect(active).toHaveText('Belgium');
  await expect(active).toHaveText('Canada');
  await map.getByRole('button', { name: 'Pause world map' }).click();
  const paused = await active.textContent();
  await page.waitForTimeout(3000);
  await expect(active).toHaveText(paused!);
  await map.getByText('Japan', { exact: true }).hover();
  await expect(map.locator('.map-caption')).toHaveText('DhakaJapan');
});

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

test('the hero search suggests products and opens their page', async ({ page }) => {
  await page.goto('/');
  const search = page.getByRole('combobox', { name: 'Find a product by name' });
  await search.fill('ome');
  const options = page.locator('#product-suggestions').getByRole('option');
  await expect(options).toHaveText(['Omeprazole Sodium Sterile', 'Esomeprazole Sodium Sterile']);
  await page.keyboard.press('ArrowDown');
  await expect(options.first()).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('Escape');
  await expect(options).toHaveCount(0);
  await expect(search).toHaveValue('ome');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/products\/omeprazole-sodium-sterile$/);
});

test('the hero search button shows the matches in the full list', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('combobox', { name: 'Find a product by name' }).fill('milk');
  await page.getByRole('button', { name: 'Find a product' }).click();
  await expect(page.locator('#catalogue-count')).toHaveText('3 of 88 products shown');
  await expect(page.locator('#catalogue')).toBeInViewport();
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

test('open suggestions and a filled inquiry are accessible', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.locator('#catalogue .inquiry-toggle').nth(2).click();
  await page.getByRole('combobox', { name: 'Find a product by name' }).fill('sod');
  await expect(page.locator('#product-suggestions').getByRole('option')).toHaveCount(6);
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(
    violations.map(({ id, nodes }) => [id, nodes.map((node) => node.target.join(' '))]),
  ).toEqual([]);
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

test('buttons swap colours under the pointer and stay in place', async ({ page }) => {
  await page.goto('/');
  const DARK_TEXT = 'rgb(28, 27, 29)';
  const WHITE_TEXT = 'rgb(255, 255, 255)';
  const buttons: [selector: string, before: string, after: string][] = [
    ['.site-nav .nav-cta', WHITE_TEXT, DARK_TEXT],
    ['#product-search button', WHITE_TEXT, DARK_TEXT],
    ['.hero-actions .btn', DARK_TEXT, WHITE_TEXT],
    ['.scene-pause', DARK_TEXT, WHITE_TEXT],
    ['.map-toggle', DARK_TEXT, WHITE_TEXT],
    ['#contact-form [type="submit"]', WHITE_TEXT, DARK_TEXT],
  ];
  for (const [selector, before, after] of buttons) {
    const button = page.locator(selector);
    await button.scrollIntoViewIfNeeded();
    await expect(button, selector).toHaveCSS('color', before);
    await button.hover();
    await expect(button, selector).toHaveCSS('color', after);
    // Still under the pointer: it did not jump away.
    expect(await button.evaluate((element) => element.matches(':hover')), selector).toBe(true);
  }
});

test('one pause button stops all motion', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Pause background motion' }).click();
  await expect(page.locator('html')).toHaveClass(/is-paused/);
  await expect(page.getByRole('button', { name: 'Play partner logos' })).toHaveCount(1);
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
