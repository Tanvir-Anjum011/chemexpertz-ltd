// @ts-check
import node from '@astrojs/node';
import sitemap from '@astrojs/sitemap';
import { defineConfig, envField } from 'astro/config';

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

export default defineConfig({
  site: 'https://www.chemexpertz.com',
  // Pages are built in advance. Only the contact form endpoint runs on the server.
  output: 'static',
  adapter: node({ mode: 'standalone', bodySizeLimit: 64 * 1024 }),
  integrations: [sitemap({ filter: (page) => !page.includes('/inquiry/') }), closePictureResizer],
  trailingSlash: 'ignore',
  security: {
    // Reject forms sent from other websites, and trust proxy headers only for our own domain.
    checkOrigin: true,
    allowedDomains: [{ hostname: 'www.chemexpertz.com' }, { hostname: 'chemexpertz.com' }],
  },
  // Everything stays in files, because the security policy blocks inline scripts and styles.
  build: { inlineStylesheets: 'never' },
  vite: { build: { assetsInlineLimit: 0 } },
  env: {
    schema: {
      RESEND_API_KEY: envField.string({ context: 'server', access: 'secret', optional: true }),
      INQUIRY_FROM_EMAIL: envField.string({ context: 'server', access: 'secret', optional: true }),
      INQUIRY_TO_EMAIL: envField.string({ context: 'server', access: 'secret', optional: true }),
    },
  },
});
