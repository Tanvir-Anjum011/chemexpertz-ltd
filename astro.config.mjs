// @ts-check
import { appendFile } from 'node:fs/promises';
import cloudflare from '@astrojs/cloudflare';
import sitemap from '@astrojs/sitemap';
import { defineConfig, envField } from 'astro/config';
import { securityHeaders } from './src/server/security-headers.ts';

/**
 * Closes Astro's picture resizer in the finished site. `npm run dev` still needs it.
 * @type {import('astro').AstroIntegration}
 */
const closePictureResizer = {
  name: 'close-picture-resizer',
  hooks: {
    'astro:config:setup': ({ command, updateConfig }) => {
      if (command !== 'build') return;
      updateConfig({ image: { endpoint: { entrypoint: './src/server/not-found.ts' } } });
    },
  },
};

/**
 * Writes the file that tells Cloudflare which headers to send with every page and picture. The free test address
 * also gets "noindex", so search engines never list it beside the real one.
 * @type {import('astro').AstroIntegration}
 */
const writeHeadersFile = {
  name: 'write-headers-file',
  hooks: {
    'astro:build:done': async ({ dir }) => {
      const headers = Object.entries(securityHeaders).map(([name, value]) => `  ${name}: ${value}`);
      const rules = [
        '/*',
        ...headers,
        'https://:site.:account.workers.dev/*',
        '  X-Robots-Tag: noindex',
      ];
      await appendFile(new URL('_headers', dir), `${rules.join('\n')}\n`);
    },
  },
};

export default defineConfig({
  site: 'https://www.chemexpertz.com',
  // Pages are built in advance. Only the contact form endpoint runs on the server.
  output: 'static',
  adapter: cloudflare({ imageService: 'compile', prerenderEnvironment: 'node' }),
  session: false,
  integrations: [
    sitemap({ filter: (page) => !page.includes('/inquiry/') }),
    closePictureResizer,
    writeHeadersFile,
  ],
  // Reject forms sent from other websites.
  security: { checkOrigin: true },
  // Everything stays in files, because the security policy blocks inline scripts and styles.
  // Every page has one address, without a slash at the end: /products/nystatin.
  build: { inlineStylesheets: 'never', format: 'file' },
  vite: { build: { assetsInlineLimit: 0 } },
  env: {
    schema: {
      RESEND_API_KEY: envField.string({ context: 'server', access: 'secret', optional: true }),
      INQUIRY_FROM_EMAIL: envField.string({ context: 'server', access: 'secret', optional: true }),
      INQUIRY_TO_EMAIL: envField.string({ context: 'server', access: 'secret', optional: true }),
    },
  },
});
