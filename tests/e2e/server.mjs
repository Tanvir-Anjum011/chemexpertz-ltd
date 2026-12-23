/**
 * Runs the finished site in Cloudflare's own runtime, the way it runs online (npm run build first). Whatever the site
 * sends to other servers is answered here, so nothing leaves the computer. With a key in RESEND_API_KEY it plays the
 * email service; the emails can be read at http://localhost:OUTBOX_PORT.
 */
import { readFile } from 'node:fs/promises';
import http from 'node:http';
import { join } from 'node:path';
import { readBuildOutput } from '@cloudflare/build-output-utils';
import { Miniflare, Response } from 'miniflare';

const { PORT, OUTBOX_PORT } = process.env;
const { config, bundleDir, assetsDir } = (await readBuildOutput(process.cwd())).workers.default;

const modules = {};
for (const [name, module] of Object.entries(config.manifest.modules)) {
  if (module.type !== 'sourcemap') {
    modules[name] = { ...module, contents: await readFile(join(bundleDir, name), 'utf8') };
  }
}
const settings = ['RESEND_API_KEY', 'INQUIRY_FROM_EMAIL', 'INQUIRY_TO_EMAIL']
  .filter((name) => process.env[name])
  .map((name) => [name, { type: 'text', value: process.env[name] }]);

const outbox = [];
async function answer(request) {
  if (request.url !== 'https://api.resend.com/emails') {
    return new Response('The site may only talk to the email service', { status: 500 });
  }
  outbox.push({ authorization: request.headers.get('Authorization'), ...(await request.json()) });
  return Response.json({ id: `test-${outbox.length}` });
}

const site = new Miniflare({
  host: 'localhost',
  port: Number(PORT),
  telemetry: { enabled: false },
  workers: [
    {
      config: {
        ...config,
        env: { ...config.env, ...Object.fromEntries(settings) },
        manifest: { mainModule: config.manifest.mainModule, modulesRoot: bundleDir, modules },
        assets: { ...config.assets, directory: assetsDir, hasUserWorker: true },
      },
      dev: { outboundService: { type: 'fetcher', handler: answer } },
    },
  ],
});
await site.ready;

if (OUTBOX_PORT) {
  http
    .createServer((_request, response) => {
      response.setHeader('Content-Type', 'application/json');
      response.end(JSON.stringify(outbox));
    })
    .listen(Number(OUTBOX_PORT), 'localhost');
}

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => void site.dispose().then(() => process.exit(0)));
}
