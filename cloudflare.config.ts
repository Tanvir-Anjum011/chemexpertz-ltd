/** How the site runs on Cloudflare. Every option: https://developers.cloudflare.com/cf/projects/cloudflare-config/ */
import { defineConfig, exports } from 'cf/config';

export default defineConfig({
  worker: {
    name: 'chemexpertz',
    compatibilityDate: '2026-12-01',
    entrypoint: './src/worker.ts',
    // The form always reaches our code, also when a browser without JavaScript sends it like a page.
    assets: { notFoundHandling: '404-page', runWorkerFirst: ['/api/*'] },
    exports: { InquiryCounter: exports.durableObject({ storage: 'sqlite' }) },
    // The free address, https://chemexpertz.<account>.workers.dev. The company domain is added here later:
    // domains: ['www.chemexpertz.com', 'chemexpertz.com'],
    workersDev: true,
    previewUrls: false,
    // Keeps our own error messages only, never the addresses of visitors.
    observability: { logs: { enabled: true, invocationLogs: false } },
  },
});
