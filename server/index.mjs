/**
 * Starts the built website: `npm run build`, then `npm run start`.
 * Astro serves the pages; this file adds the security headers to every response.
 * PORT and HOST come from the environment (default: http://localhost:4321).
 */
import { securityHeaders } from './security-headers.mjs';

process.env.ASTRO_NODE_AUTOSTART = 'disabled';
process.env.PORT ??= '4321';
const { startServer } = await import('../dist/server/entry.mjs');

const { server: site, done } = startServer();
const server = site.server;

// First in line, so the headers are set before Astro answers.
server.prependListener('request', (_request, response) => {
  for (const [name, value] of Object.entries(securityHeaders)) response.setHeader(name, value);
});

// Drop connections that are too slow to be a real visitor.
server.headersTimeout = 10_000;
server.requestTimeout = 30_000;

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    server.close(() => process.exit(0));
    server.closeIdleConnections();
  });
}

await done;
