/** What moves: the map, the partner logos, the product picture and the buttons, and how to stop it. */
import { expect, test } from '@playwright/test';

test.use({ contextOptions: { reducedMotion: 'no-preference' } });

test('the world map visits one country after another and can be paused', async ({ page }) => {
  await page.goto('/');
  const map = page.locator('#world-map');
  const active = map.locator('.map-button[aria-pressed="true"]');
  await map.scrollIntoViewIfNeeded();
  await expect(active).toHaveText('Belgium');
  await expect(active).toHaveText('Canada');
  await map.getByRole('button', { name: 'Pause world map' }).click();
  const paused = await active.textContent();
  await page.waitForTimeout(2900);
  await expect(active).toHaveText(paused!);
});

test('a chosen country is shown on the map, with mouse, keyboard or touch', async ({ page }) => {
  await page.goto('/');
  const map = page.locator('#world-map');
  const tip = map.locator('.map-tip');
  await map.getByRole('button', { name: 'Japan' }).click();
  await expect(tip).toHaveText('Japan');
  await expect(map.locator('.map-route.is-active')).toHaveCount(1);
  await page.keyboard.press('Tab');
  await expect(tip).toHaveText('Korea');

  // On a phone the map moves to the country, the page itself stays where it is.
  await page.setViewportSize({ width: 375, height: 800 });
  const before = await page.evaluate(() => {
    document.querySelector('.map-countries')!.scrollIntoView({ block: 'end', behavior: 'instant' });
    return scrollY;
  });
  await map.getByRole('button', { name: 'USA' }).click();
  await expect
    .poll(() => map.locator('.map-scroll').evaluate((element) => element.scrollLeft))
    .toBeLessThan(40);
  expect(Math.abs((await page.evaluate(() => scrollY)) - before)).toBeLessThan(3);
});

test('partner logos rest, move on by one card and stop when asked', async ({ page }) => {
  await page.goto('/');
  const row = page.locator('.partner-row').first();
  const middle = row.locator('.partner-card.is-lit .partner-name');
  await page.locator('.partner-rows').scrollIntoViewIfNeeded();
  await page.mouse.move(5, 5);
  const first = await middle.textContent();
  await expect(middle).not.toHaveText(first!); // it moved on by itself

  await page.locator('#partners-toggle').click();
  const second = await middle.textContent();
  await page.waitForTimeout(2500);
  await expect(middle).toHaveText(second!);

  await page.locator('#partners-next').click();
  await expect(middle).not.toHaveText(second!);
  await page.locator('#partners-previous').click();
  await expect(middle).toHaveText(second!);

  // Far more steps than there are logos: the loop never shows an empty place.
  for (let step = 0; step < 45; step++) {
    await page.evaluate(() => document.querySelector<HTMLElement>('#partners-next')!.click());
  }
  await page.waitForTimeout(1300);
  const gaps = await page.locator('.partner-row').evaluateAll(
    (rows) =>
      rows.filter((element) => {
        const cards = [...element.querySelectorAll('.partner-card')].map((card) =>
          card.getBoundingClientRect(),
        );
        return (
          Math.min(...cards.map((box) => box.left)) > 0 ||
          Math.max(...cards.map((box) => box.right)) < innerWidth
        );
      }).length,
  );
  expect(gaps).toBe(0);
});

test('every partner logo loads, with spare pixels for sharp screens', async ({ page }) => {
  await page.goto('/');
  await page.locator('.partner-rows').scrollIntoViewIfNeeded();
  await expect
    .poll(() =>
      page.locator('.partner-card img').evaluateAll((images) =>
        images
          .map((image) => image as HTMLImageElement)
          .filter((image) => !image.complete || image.naturalWidth < image.width * 1.5)
          .map((image) => image.src),
      ),
    )
    .toEqual([]);
});

test('the vial opens under the pointer and closes afterwards', async ({ page }) => {
  await page.goto('/products/nystatin');
  const stage = page.locator('#product-stage');
  const lid = stage.locator('.vial-lid');
  const lift = () =>
    lid.evaluate((element) => new DOMMatrix(getComputedStyle(element).transform).m42);
  await stage.hover();
  await expect.poll(lift).toBeLessThan(-20);
  await expect(stage.locator('.vial-mote').first()).toHaveCSS('animation-name', 'mote-rise');
  await page.mouse.move(1200, 700);
  await expect.poll(lift).toBeGreaterThan(-1);

  // Pointing at the fact about samples opens it too.
  await page.locator('[data-fact="samples"]').hover();
  await expect.poll(lift).toBeLessThan(-20);
});

test('on a touch screen a tap opens and closes the vial', async ({ browser, baseURL }) => {
  const page = await browser.newPage({
    baseURL: baseURL!,
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 844 },
    reducedMotion: 'reduce', // without the greeting on arrival
  });
  await page.goto('/products/nystatin');
  const stage = page.locator('#product-stage');
  await stage.tap({ position: { x: 190, y: 250 } });
  await expect(stage).toHaveClass(/is-live/);
  await stage.tap({ position: { x: 190, y: 250 } });
  await expect(stage).not.toHaveClass(/is-live/);
  await page.close();
});

test('the arrows lead from product to product and never end', async ({ page }) => {
  await page.goto('/products/alverine-citrate');
  await expect(page.locator('#nav-links [aria-current]')).toContainText('Products');
  await page.getByRole('link', { name: 'Previous product' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Stable Bleaching Powder');
  await page.getByRole('link', { name: 'Next product' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Alverine Citrate');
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
    ['.map-head .motion-toggle', DARK_TEXT, WHITE_TEXT],
    ['.partner-controls .motion-toggle', DARK_TEXT, WHITE_TEXT],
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

test('the contact panel answers the pointer', async ({ page }) => {
  await page.goto('/#contact');
  const panel = page.locator('.contact-info');
  await expect(panel).toHaveCSS('translate', 'none');
  await panel.hover();
  await expect(panel).toHaveCSS('translate', '14px');
  await expect(panel.locator('.molecule-atom').first()).toHaveCSS('animation-name', 'atom-breathe');
});

test('one pause button stops all motion', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Pause background motion' }).click();
  await expect(page.locator('html')).toHaveClass(/is-paused/);
  await expect(page.getByRole('button', { name: 'Play partner logos' })).toHaveCount(1);
});

test('visitors who prefer no motion get a still site', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.locator('#world-map').scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  const moving = await page.evaluate(
    () => document.getAnimations().filter((animation) => animation.playState === 'running').length,
  );
  expect(moving).toBe(0);
  await expect(page.locator('#partners-toggle')).toBeHidden();
});
