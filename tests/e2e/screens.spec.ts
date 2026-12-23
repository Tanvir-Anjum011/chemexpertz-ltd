/** What visitors see: every kind of page on every screen size, without errors and accessible to all. */
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

/** From small phones to large monitors, including both sides of every layout change. */
const WIDTHS = [
  320, 360, 375, 390, 430, 480, 560, 600, 640, 641, 760, 768, 820, 900, 901, 1000, 1024, 1100, 1280,
  1440, 1728, 1920, 2560,
];
const PAGES = [
  '/',
  '/products/nystatin',
  '/products/milk-fat',
  '/products/stable-bleaching-powder-calcium-hypochlorite-34-36',
  '/does-not-exist',
  '/inquiry/not-sent',
];
/** Common computer screens: what is left of them inside a browser window. */
const COMPUTERS = [
  { width: 1366, height: 625 },
  { width: 1280, height: 720 },
  { width: 1440, height: 789 },
  { width: 1728, height: 990 },
  { width: 1920, height: 970 },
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
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
  });
}

/** How far the page can be moved sideways, which should be nowhere. */
const sidewaysRoom = (page: Page) =>
  page.evaluate(() => {
    scrollTo({ left: 500, behavior: 'instant' });
    const { scrollWidth, clientWidth } = document.documentElement;
    return { wider: scrollWidth - clientWidth, moved: scrollX };
  });

const findViolations = async (page: Page) => {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  return violations.map(({ id, nodes }) => ({
    id,
    where: nodes.map((node) => node.target.join(' ')).slice(0, 5),
  }));
};

for (const path of PAGES) {
  test(`no sideways scrolling on any screen: ${path}`, async ({ page }) => {
    await page.goto(path);
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 800 });
      expect(await sidewaysRoom(page), `${width}px`).toEqual({ wider: 0, moved: 0 });
    }
  });

  test(`no errors, blocked files or outside requests: ${path}`, async ({ page, baseURL }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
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

  test(`accessible (WCAG 2.2 AA rules) on phone and computer: ${path}`, async ({ page }) => {
    for (const width of [375, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(path);
      expect(await findViolations(page), `${width}px`).toEqual([]);
      await expect(page.locator('h1')).toHaveCount(1);
    }
  });
}

test('open suggestions and a filled inquiry are accessible', async ({ page }) => {
  await page.goto('/');
  await page.locator('#catalogue .inquiry-toggle').nth(2).click();
  await page.locator('.nav-search-toggle').click();
  await page.getByRole('combobox', { name: 'Find a product by name' }).fill('sod');
  await expect(page.locator('#product-suggestions').getByRole('option')).toHaveCount(6);
  expect(await findViolations(page)).toEqual([]);
});

// All 88 product pages, in four groups that run at the same time.
for (const part of [0, 1, 2, 3]) {
  test(`every product page works on a small phone and a computer (part ${part + 1})`, async ({
    page,
  }) => {
    const problems = collectProblems(page);
    await page.goto('/');
    const paths = await page
      .locator('.item-link')
      .evaluateAll((links) => links.map((link) => (link as HTMLAnchorElement).pathname));
    expect(paths).toHaveLength(88);
    for (const path of paths.filter((_, index) => index % 4 === part)) {
      await page.goto(path, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('footer')).toHaveCount(0);
      for (const width of [320, 1280]) {
        await page.setViewportSize({ width, height: 720 });
        expect(await sidewaysRoom(page), `${path} at ${width}px`).toEqual({ wider: 0, moved: 0 });
      }
    }
    expect(problems).toEqual([]);
  });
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

test('on a computer the contact section and a product page each fit on one screen', async ({
  page,
}) => {
  for (const size of COMPUTERS) {
    const label = `${size.width} x ${size.height}`;
    await page.setViewportSize(size);
    await page.goto('/products/amoxicillin-sodium-sterile');
    const overflow = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    expect(overflow, `product page at ${label}`).toBeLessThanOrEqual(1);

    await page.goto('/#contact');
    await page.waitForTimeout(250);
    const visible = await page.evaluate(() => {
      const bar = document.querySelector('.site-nav')!.getBoundingClientRect();
      return [...document.querySelectorAll('.contact-grid > *')].every((panel) => {
        const box = panel.getBoundingClientRect();
        return box.top >= bar.bottom && box.bottom <= innerHeight;
      });
    });
    expect(visible, `contact section at ${label}`).toBe(true);
  }
});

test('the logo always stands on the white part of the navigation bar, clear of the tabs', async ({
  page,
}) => {
  await page.goto('/');
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 800 });
    const gaps = await page.evaluate(() => {
      const box = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
      const logo = box('.site-nav .logo');
      const wave = document.querySelector<SVGSVGElement>('.nav-wave--plate')!;
      const path = wave.querySelector('path')!;
      const matrix = path.getScreenCTM()!;
      /** Where the white ends at this height of the screen. */
      const edgeAt = (y: number) => {
        let x = box('.nav-wave--plate').right;
        const point = () => new DOMPoint(x, y).matrixTransform(matrix.inverse());
        while (x > 0 && !path.isPointInFill(point())) x--;
        return x;
      };
      const next = [...document.querySelectorAll('.nav-links li a, .nav-menu')]
        .map((control) => control.getBoundingClientRect())
        .filter((control) => control.width > 0);
      return {
        besideLogo: Math.min(edgeAt(logo.top), edgeAt(logo.bottom)) - logo.right,
        beforeTabs: Math.min(...next.map((control) => control.left - edgeAt(control.bottom))),
      };
    });
    expect(gaps.besideLogo, `white beside the logo at ${width}px`).toBeGreaterThanOrEqual(4);
    expect(gaps.beforeTabs, `orange before the tabs at ${width}px`).toBeGreaterThanOrEqual(4);
  }
});

test('controls are large enough to touch on a phone', async ({ page }) => {
  for (const width of [320, 375]) {
    await page.setViewportSize({ width, height: 800 });
    for (const path of ['/', '/products/nystatin']) {
      await page.goto(path);
      const small = await page.evaluate(() => {
        const controls = 'button, .btn, .item-link, .field, .map-button';
        /** Some controls react a little beyond what is visible, through an invisible ::after. */
        const beyond = (element: Element, side: 'left' | 'right') =>
          Math.max(0, -parseFloat(getComputedStyle(element, '::after')[side]) || 0);
        return [...document.querySelectorAll<HTMLElement>(controls)]
          .filter((element) => element.offsetParent)
          .map((element) => {
            const { width, height } = element.getBoundingClientRect();
            const reach = width + beyond(element, 'left') + beyond(element, 'right');
            return { name: element.ariaLabel ?? element.textContent.trim(), reach, height };
          })
          .filter(({ reach, height }) => reach < 44 || height < 44)
          .map(({ name, reach, height }) => `${name} ${Math.round(reach)}x${Math.round(height)}`);
      });
      expect(small, `${path} at ${width}px`).toEqual([]);
    }
  }
});

test('the facts of a product never touch each other', async ({ page }) => {
  await page.goto('/products/amoxicillin-sodium-sterile');
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 800 });
    const touching = await page.locator('.fact').evaluateAll(
      (facts) =>
        facts.filter((fact) => {
          const label = fact.querySelector('dt .mono')!.getBoundingClientRect();
          const value = fact.querySelector('dd')!.getBoundingClientRect();
          return label.right + 6 > value.left && label.bottom > value.top;
        }).length,
    );
    expect(touching, `${width}px`).toBe(0);
  }
});
