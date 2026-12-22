import { defineConfig } from '@playwright/test';

const PORT = 4399;

/** Runs against the real built site (npm run build first), in the installed Google Chrome. */
export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  workers: 6,
  reporter: 'list',
  use: { baseURL: `http://localhost:${PORT}`, channel: 'chrome' },
  webServer: {
    // Starts without email settings, so tests can never send a real email.
    command: 'node server/index.mjs',
    env: { PORT: String(PORT), RESEND_API_KEY: '', INQUIRY_FROM_EMAIL: '', INQUIRY_TO_EMAIL: '' },
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
  },
});
