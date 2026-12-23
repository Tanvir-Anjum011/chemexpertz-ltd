import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig, type PlaywrightTestConfig } from '@playwright/test';

/** Set E2E_PORT to run several parts of the tests at the same time, each with its own servers. */
const PORT = Number(process.env['E2E_PORT'] ?? 4399);
export const MAIL_PORT = PORT + 100;
export const OUTBOX_PORT = PORT + 200;

/**
 * Runs against the finished site (npm run build first), in the installed Google Chrome. E2E_BROWSER=firefox and
 * E2E_BROWSER=webkit, the engine of Safari, use Playwright's own copies; install them once with
 * `npx playwright install firefox webkit`.
 */
const browsers: Record<string, () => NonNullable<PlaywrightTestConfig['use']>> = {
  chrome: () => ({ channel: 'chrome' }),
  firefox: () => ({ browserName: 'firefox', launchOptions: { env: firefoxHome() } }),
  webkit: () => ({ browserName: 'webkit' }),
};
const browser = process.env['E2E_BROWSER'] ?? 'chrome';

/** On a Mac, Firefox only starts when it finds its folder in the user's Library. This gives it one of its own. */
function firefoxHome() {
  const home = resolve('test-results/firefox-home');
  mkdirSync(`${home}/Library/Application Support/Firefox`, { recursive: true });
  return { ...process.env, HOME: home, CFFIXED_USER_HOME: home } as Record<string, string>;
}

export default defineConfig({
  testDir: 'tests/e2e',
  outputDir: `test-results/${PORT}`,
  fullyParallel: true,
  timeout: 60_000, // a laptop that saves power needs longer
  workers: 4,
  reporter: 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    // Tests that are about movement switch it on themselves; the others run faster without it.
    contextOptions: { reducedMotion: 'reduce' },
  },
  projects: [{ name: browser, use: browsers[browser]?.() ?? {} }],
  webServer: [
    {
      // The site before email is set up: it can never send a real email.
      command: 'node tests/e2e/server.mjs',
      env: { PORT: String(PORT) },
      url: `http://localhost:${PORT}`,
      reuseExistingServer: false,
    },
    {
      // The same site with a pretend email service, to test sending without sending anything.
      command: 'node tests/e2e/server.mjs',
      env: {
        PORT: String(MAIL_PORT),
        OUTBOX_PORT: String(OUTBOX_PORT),
        RESEND_API_KEY: 'test-key',
        INQUIRY_FROM_EMAIL: 'Website <site@example.test>',
        INQUIRY_TO_EMAIL: 'office@example.test',
      },
      url: `http://localhost:${MAIL_PORT}`,
      reuseExistingServer: false,
    },
  ],
});
