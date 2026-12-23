/** What moves: the openings, the map, the partner logos, the product picture and the buttons, and how to stop it. */
import { expect, test, type Page } from '@playwright/test';

test.use({ contextOptions: { reducedMotion: 'no-preference' } });

test('the navigation bar opens when a visitor arrives and stays still between our pages', async ({
  page,
}) => {
  const waveAnimation = () =>
    page.locator('.nav-wave--plate').evaluate((wave) => getComputedStyle(wave).animationName);
  await page.goto('/');
  expect(await waveAnimation()).toBe('wave-in');
  await page.locator('.item-link').first().click();
  await page.waitForURL('**/products/**');
  expect(await waveAnimation()).toBe('none');
});

test('texts can be read from the first moment a page opens', async ({ page }) => {
  for (const [path, texts] of [
    ['/', '.hero h1, .hero h1 span, .hero-lead, .hero-name'],
    ['/products/nystatin', '.product-title, h1, .facts, .product-actions, .product-note'],
  ] as const) {
    await page.goto(path, { waitUntil: 'commit' });
    await page.locator(texts).last().waitFor();
    const opacities = await page
      .locator(texts)
      .evaluateAll((elements) => elements.map((element) => getComputedStyle(element).opacity));
    expect(new Set(opacities), path).toEqual(new Set(['1']));
  }
});

test('after the opening everything stands exactly in its place', async ({ page }) => {
  for (const path of ['/', '/products/nystatin', '/products/milk-fat']) {
    await page.goto(path);
    // The bottles are held, because the title moves aside for their close-up.
    await page.locator('[data-motion-toggle]').first().click();
    await page.waitForTimeout(2200);
    const moved = await page
      .locator(
        '.nav-wave, .hero h1 span, .hero-head > *, .hero-foot > *, .director-card, .stats > li, .stage-plinth, .stage-object, .stage-canvas, .stage-dial, .product-info > *',
      )
      .evaluateAll((elements) =>
        elements
          .filter((element) => {
            const { translate, scale, rotate, opacity } = getComputedStyle(element);
            return [translate, scale, rotate].some((value) => value !== 'none') || opacity !== '1';
          })
          .map((element) => element.className.toString()),
      );
    expect(moved, path).toEqual([]);
  }
});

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

test('a chosen country is shown on the map, with mouse, keyboard or touch', async ({
  page,
  browserName,
}) => {
  await page.goto('/');
  const map = page.locator('#world-map');
  const tip = map.locator('.map-tip');
  await map.getByRole('button', { name: 'Japan' }).click();
  await expect(tip).toHaveText('Japan');
  await expect(map.locator('.map-route.is-active')).toHaveCount(1);
  // Safari does not focus a pressed button, and there Option + Tab moves from button to button.
  await map.getByRole('button', { name: 'Japan' }).focus();
  await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');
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

/** How fast each row of partner logos moves, in pixels per second; to the left is negative. */
async function rowSpeeds(page: Page, seconds = 1) {
  const look = () =>
    page.locator('.partner-track').evaluateAll((tracks) =>
      tracks.map((track) => ({
        x: new DOMMatrix(getComputedStyle(track).transform).m41,
        at: Number(document.timeline.currentTime), // the clock the animation itself runs on
        loop: track.scrollWidth / 2, // the list is there twice
      })),
    );
  const before = await look();
  await page.waitForTimeout(seconds * 1000);
  const after = await look();
  return after.map(({ x, at, loop }, row) => {
    const start = before[row]!;
    let moved = x - start.x;
    if (Math.abs(moved) > loop / 2) moved -= Math.sign(moved) * loop; // it went round
    return (moved / (at - start.at)) * 1000;
  });
}

test('partner logos roll by themselves, also under a resting mouse, until paused', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 800 });
  await page.goto('/');
  const container = page.locator('.partner-rows');
  const bringIntoView = () =>
    container.evaluate((element) => element.scrollIntoView({ block: 'center' }));

  // The page scrolls and the logos arrive under a mouse that does not move.
  await page.mouse.move(720, 400);
  await bringIntoView();
  await page.waitForTimeout(1500);
  expect(await container.evaluate((element) => element.matches(':hover'))).toBe(true);
  const [first = 0, second = 0] = await rowSpeeds(page);
  expect(first).toBeLessThan(-25);
  expect(second).toBeGreaterThan(25);

  // Pointing at them slows them down for reading, but they never stand still.
  await page.mouse.move(700, 410, { steps: 3 });
  await page.waitForTimeout(1500);
  const [slowFirst = 0, slowSecond = 0] = await rowSpeeds(page);
  expect(slowFirst).toBeLessThan(-5);
  expect(slowFirst).toBeGreaterThan(-22);
  expect(slowSecond).toBeGreaterThan(5);
  expect(slowSecond).toBeLessThan(22);

  // The pause button stops them, and the arrows still work.
  await page.locator('#partners-toggle').click();
  await page.waitForTimeout(1500);
  expect((await rowSpeeds(page, 0.5)).map(Math.abs)).toEqual([0, 0]);
  const middle = page.locator('.partner-row').first().locator('.is-lit .partner-name');
  const shown = await middle.textContent();
  await page.locator('#partners-next').click();
  await expect(middle).not.toHaveText(shown!);
  await page.waitForTimeout(1500);
  await page.locator('#partners-previous').click();
  await expect(middle).toHaveText(shown!);
});

test('the rows of partner logos never show an empty place', async ({ page }) => {
  await page.goto('/');
  await page.locator('.partner-rows').scrollIntoViewIfNeeded();
  for (const button of ['#partners-next', '#partners-previous']) {
    // Far more steps than there are logos, and a look in between.
    for (let round = 0; round < 6; round++) {
      await page.evaluate((id) => {
        for (let step = 0; step < 9; step++) document.querySelector<HTMLElement>(id)!.click();
      }, button);
      await page.waitForTimeout(150);
      const gaps = await page.locator('.partner-row').evaluateAll(
        (rows) =>
          rows.filter((row) => {
            const boxes = [...row.querySelectorAll('.partner-card')].map((card) =>
              card.getBoundingClientRect(),
            );
            const left = Math.min(...boxes.map((box) => box.left));
            const right = Math.max(...boxes.map((box) => box.right));
            const room = row.parentElement!.getBoundingClientRect();
            return left > room.left + 1 || right < room.right - 1;
          }).length,
      );
      expect(gaps, `${button}, round ${round + 1}`).toBe(0);
    }
  }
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

/** How much the drawn bottle changes: a rough fingerprint of its canvas. */
const fingerprint = (page: Page) =>
  page.locator('.stage-canvas').evaluate((element) => {
    const small = document.createElement('canvas');
    small.width = 40;
    small.height = 48;
    const context = small.getContext('2d')!;
    context.drawImage(element as HTMLCanvasElement, 0, 0, 40, 48);
    return [...context.getImageData(0, 0, 40, 48).data].join();
  });

test('the bottle opens under the pointer and closes afterwards', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/products/fluconazole');
  const stage = page.locator('#product-stage');
  await expect(stage).toHaveClass(/is-drawn/);
  await stage.hover();
  await expect(stage).toHaveClass(/is-live/);
  await page.waitForTimeout(1300);
  const opened = await fingerprint(page);
  await page.mouse.move(1200, 700);
  await expect(stage).not.toHaveClass(/is-live/);
  await page.waitForTimeout(2600);
  expect(await fingerprint(page)).not.toBe(opened);

  // The facts act on the bottle: samples open it, the monograph frames the label.
  await page.locator('[data-fact="samples"]').hover();
  await expect(stage).toHaveClass(/is-live/);
  await page.locator('[data-fact="monograph"]').hover();
  await expect(stage).not.toHaveClass(/is-live/);
  await expect(page.locator('.stage-frame')).toHaveCSS('opacity', '1');
});

test('a product page shows its bottle even when it cannot be drawn', async ({ page }) => {
  await page.route(/-open.*\.(avif|webp)$/, (route) => route.abort());
  await page.goto('/products/nystatin');
  const bottle = page.locator('.stage-object .bottle');
  await page.waitForTimeout(1200);
  await expect(bottle).toHaveCSS('opacity', '1');
  await expect(bottle.locator('.bottle-label')).toContainText('Nystatin');
});

test('on a touch screen a tap opens and closes the bottle', async ({ browser, baseURL }) => {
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

test('buttons fill with liquid under the pointer and stay in place', async ({ page }) => {
  await page.goto('/');
  const DARK_TEXT = 'rgb(28, 27, 29)';
  const WHITE_TEXT = 'rgb(255, 255, 255)';
  const buttons: [selector: string, before: string, after: string][] = [
    ['.site-nav .nav-cta', WHITE_TEXT, DARK_TEXT],
    ['.nav-search-toggle', DARK_TEXT, WHITE_TEXT],
    ['.hero-dock .btn--dark', WHITE_TEXT, DARK_TEXT],
    ['.hero-dock .hero-wide', DARK_TEXT, WHITE_TEXT],
    ['.hero-foot .motion-toggle', DARK_TEXT, WHITE_TEXT],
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
    await expect(button, selector).toHaveCSS('--fill', '102%');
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
  await expect(panel.locator('.contact-molecule')).not.toHaveCSS('transform', 'none');
});

test('everything still works when the styles arrive late, as on a slow connection', async ({
  page,
}) => {
  const problems: string[] = [];
  page.on('pageerror', (error) => problems.push(error.message));
  await page.route('**/*.css', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 700));
    await route.continue();
  });
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/');
  await expect(page.locator('.hero')).toHaveClass(/is-ready/);
  const hero = await page.evaluate(() => ({
    canvas: document.querySelector<HTMLCanvasElement>('.hero-canvas')!.width,
    page: document.querySelector('.hero')!.clientWidth,
  }));
  expect(hero.canvas).toBeGreaterThanOrEqual(hero.page * 0.5);
  await page.locator('.partner-rows').scrollIntoViewIfNeeded();
  await page.waitForTimeout(1500);
  const [first = 0, second = 0] = await rowSpeeds(page);
  expect(first).toBeLessThan(-5);
  expect(second).toBeGreaterThan(5);
  const tab = await page.evaluate(() => {
    const mark = document.querySelector('.nav-indicator')!.getBoundingClientRect();
    const current = document.querySelector('.nav-links .is-current')!.getBoundingClientRect();
    return Math.abs(mark.left - current.left) + Math.abs(mark.width - current.width);
  });
  expect(tab, 'the mark stands behind the current tab').toBeLessThan(3);
  await page.goto('/products/nystatin');
  await expect(page.locator('.product-stage')).toHaveClass(/is-drawn|is-framed/);
  expect(problems).toEqual([]);
});

test('one pause button stops all motion', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Pause bottles' }).click();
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
