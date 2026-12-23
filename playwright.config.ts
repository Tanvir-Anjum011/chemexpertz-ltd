import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from '@playwright/test';

/** Set E2E_PORT to run several parts of the tests at the same time, each with its own servers. */
const PORT = Number(process.env['E2E_PORT'] ?? 4399);
export const MAIL_PORT = PORT + 100;
export const OUTBOX_PORT = PORT + 200;

const settings = { RESEND_API_KEY: '', INQUIRY_FROM_EMAIL: '', INQUIRY_TO_EMAIL: '' };

/**
 * Runs against the real built site (npm run build first), in the installed Google Chrome. With
 * E2E_BROWSERS=all also in Firefox and in WebKit, the engine of Safari; install those two once with
 * `npx playwright install firefox webkit`.
 */
const everyBrowser = process.env['E2E_BROWSERS'] === 'all';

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
  workers: 4,
  reporter: 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    // Tests that are about movement switch it on themselves; the others run faster without it.
    contextOptions: { reducedMotion: 'reduce' },
  },
  projects: [
    { name: 'chrome', use: { channel: 'chrome' } },
    ...(everyBrowser
      ? [
          {
            name: 'firefox',
            use: { browserName: 'firefox' as const, launchOptions: { env: firefoxHome() } },
          },
          { name: 'webkit', use: { browserName: 'webkit' as const } },
        ]
      : []),
  ],
  webServer: [
    {
      // The site before email is set up: it can never send a real email.
      command: 'node server/index.mjs',
      env: { ...settings, PORT: String(PORT) },
      url: `http://localhost:${PORT}`,
      reuseExistingServer: false,
    },
    {
      // The same site with a pretend email service, to test sending without sending anything.
      command: 'node --import ./tests/e2e/fake-email-service.mjs server/index.mjs',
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
