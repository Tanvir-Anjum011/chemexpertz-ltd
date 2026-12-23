/** The first screen: bottles in a row, the close-up, choosing a bottle, and what happens when something is missing. */
import { expect, test, type Page } from '@playwright/test';

/** A small copy of what the canvas shows. */
const look = (page: Page) =>
  page.locator('.hero-canvas').evaluate((element) => {
    const small = document.createElement('canvas');
    small.width = 72;
    small.height = 40;
    const context = small.getContext('2d')!;
    context.drawImage(element as HTMLCanvasElement, 0, 0, 72, 40);
    return [...context.getImageData(0, 0, 72, 40).data];
  });
/** The average difference between two such copies, from 0 to 255. */
const difference = (one: number[], two: number[]) =>
  one.reduce((sum, value, index) => sum + Math.abs(value - two[index]!), 0) / one.length;

test.describe('moving', () => {
  test.use({ contextOptions: { reducedMotion: 'no-preference' } });

  test('the camera moves in on a bottle and shows its facts, then the next one follows', async ({
    page,
  }) => {
    test.setTimeout(60_000);
    await page.setViewportSize({ width: 1440, height: 800 });
    await page.goto('/');
    const hero = page.locator('.hero');
    const facts = page.locator('.hero-facts > li');
    await expect(hero).toHaveClass(/is-ready/);
    await expect(facts.first()).toHaveCSS('opacity', '0');
    await expect(hero).toHaveClass(/is-close/, { timeout: 12_000 });
    await expect(facts.first()).toHaveCSS('opacity', '1');
    await expect(facts.first()).toContainText('USP');

    // The title is never away: it only makes room.
    await expect(page.getByRole('heading', { level: 1 })).toBeInViewport();
    await expect(page.getByRole('heading', { level: 1 })).toHaveCSS('opacity', '1');

    await expect(hero).not.toHaveClass(/is-close/, { timeout: 25_000 });
    await expect(page.locator('[data-show="name"]')).toHaveText('Cod Liver Oil', {
      timeout: 12_000,
    });
    await expect(page.locator('[data-show="link"]')).toHaveAttribute(
      'href',
      '/products/cod-liver-oil',
    );
  });

  test('choosing another bottle during a close-up moves the camera back first', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 800 });
    await page.goto('/');
    const hero = page.locator('.hero');
    await expect(hero).toHaveClass(/is-ready/);
    await page.getByRole('button', { name: 'Look inside: Itraconazole 22% Pellets' }).click();
    await expect(hero).toHaveClass(/is-close/, { timeout: 10_000 });
    await page.getByRole('button', { name: 'Show Fluconazole' }).click();
    await expect(hero).not.toHaveClass(/is-close/);
    await expect(page.locator('[data-show="name"]')).toHaveText('Fluconazole', { timeout: 8_000 });
  });

  test('pressing a bottle in the row brings it to the middle', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 800 });
    await page.goto('/');
    await expect(page.locator('.hero')).toHaveClass(/is-ready/);
    await page.waitForTimeout(1200);
    const stage = (await page.locator('.hero-stage').boundingBox())!;
    // The next bottle stands a little more than a sixth of the screen to the right.
    await page.mouse.click(stage.x + stage.width / 2 + 268, stage.y + stage.height * 0.6);
    await expect(page.locator('[data-show="name"]')).toHaveText('Cod Liver Oil');
  });

  test('the pause button holds the bottles still', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.hero')).toHaveClass(/is-ready/);
    await page.waitForTimeout(1500);
    await page.getByRole('button', { name: 'Pause bottles' }).click();
    await page.mouse.move(5, 5);
    await page.waitForTimeout(300);
    const before = await look(page);
    await page.waitForTimeout(2500);
    expect(difference(before, await look(page))).toBeLessThan(0.05);
    await page.getByRole('button', { name: 'Play bottles' }).click();
    await expect(page.locator('.hero')).toHaveClass(/is-close/, { timeout: 12_000 });
  });

  test('the bottle still opens when the film of the clusters is refused', async ({ page }) => {
    const problems: string[] = [];
    page.on('pageerror', (error) => problems.push(error.message));
    await page.route('**/*.mp4', (route) => route.abort());
    await page.goto('/');
    await expect(page.locator('.hero')).toHaveClass(/is-close/, { timeout: 15_000 });
    await page.waitForTimeout(2500);
    expect(problems).toEqual([]);
  });
});

test('with reduced motion the bottles stand still and can be chosen one by one', async ({
  page,
}) => {
  const films: string[] = [];
  page.on('request', (request) => {
    if (request.url().endsWith('.mp4')) films.push(request.url());
  });
  await page.goto('/');
  await expect(page.locator('.hero')).toHaveClass(/is-ready/);
  await page.waitForTimeout(400);
  const first = await look(page);
  await page.waitForTimeout(1500);
  expect(difference(first, await look(page))).toBe(0);
  await page.getByRole('button', { name: 'Show Fluconazole' }).click();
  await expect(page.locator('[data-show="name"]')).toHaveText('Fluconazole');
  expect(difference(first, await look(page))).toBeGreaterThan(1);
  expect(films).toEqual([]);
});

test('a browser that cannot show AVIF gets the bottles as WebP', async ({ page }) => {
  await page.route('**/*.avif', (route) => route.abort());
  await page.goto('/');
  await expect(page.locator('.hero')).toHaveClass(/is-ready/);
  await page.waitForTimeout(300);
  const picture = await look(page);
  // The bottles are really there: the picture is far from one plain colour.
  const mean = picture.reduce((sum, value) => sum + value, 0) / picture.length;
  const spread = picture.reduce((sum, value) => sum + Math.abs(value - mean), 0) / picture.length;
  expect(spread).toBeGreaterThan(6);
});

test('without any picture the title, the name and the buttons still work', async ({ page }) => {
  const problems: string[] = [];
  page.on('pageerror', (error) => problems.push(error.message));
  await page.route(/\.(avif|webp)$/, (route) => route.abort());
  await page.goto('/');
  await expect(page.locator('.hero')).toHaveClass(/has-no-pictures/);
  await expect(page.getByRole('heading', { level: 1 })).toBeInViewport();
  await page.getByRole('button', { name: 'Show Cod Liver Oil' }).click();
  await page.locator('[data-show="link"]').click();
  await expect(page).toHaveURL(/\/products\/cod-liver-oil$/);
  expect(problems).toEqual([]);
});

test('on every screen the title, the bottles and the buttons fit on the first screen', async ({
  page,
}) => {
  for (const [width, height] of [
    [360, 740],
    [393, 852],
    [390, 844],
    [430, 932],
    [768, 1024],
    [1024, 768],
    [1280, 720],
    [1366, 650],
    [1440, 800],
    [1728, 990],
    [1920, 1000],
  ] as const) {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    await expect(page.locator('.hero')).toHaveClass(/is-ready/);
    const parts = await page.evaluate(() => {
      const box = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
      return {
        bar: box('.site-nav').bottom,
        title: box('.hero h1').top,
        lead: box('.hero-lead').bottom,
        stage: box('.hero-stage'),
        dock: box('.hero-dock').bottom,
        /** The empty space left and right of the buttons in their card. */
        sides: [
          box('.hero-actions').left - box('.hero-dock').left,
          box('.hero-dock').right - box('.hero-actions').right,
        ],
        cut: [...document.querySelectorAll<HTMLElement>('.hero-actions .btn .roll-label')]
          .filter((label) => label.offsetParent)
          .filter((label) => label.firstElementChild!.scrollWidth > label.clientWidth + 1)
          .map((label) => label.textContent),
      };
    });
    const size = `${width} x ${height}`;
    expect(parts.title, `title below the bar at ${size}`).toBeGreaterThan(parts.bar);
    expect(parts.stage.top, `bottles below the text at ${size}`).toBeGreaterThanOrEqual(
      parts.lead - 0.5,
    );
    expect(parts.stage.height, `room for the bottles at ${size}`).toBeGreaterThan(220);
    expect(parts.dock, `dock on the first screen at ${size}`).toBeLessThanOrEqual(height);
    expect(parts.cut, `button texts at ${size}`).toEqual([]);
    if (width <= 700) {
      const [left = 0, right = 0] = parts.sides;
      expect(Math.abs(left - right), `buttons in the middle at ${size}`).toBeLessThan(2);
    }
  }
});
