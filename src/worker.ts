/**
 * The part of the site that runs on Cloudflare's servers. Finished pages, pictures and scripts never pass through
 * here: Cloudflare sends them itself, with the headers of the `_headers` file (astro.config.mjs). Only the contact
 * form and unknown addresses do.
 */
import { handle } from '@astrojs/cloudflare/handler';
import { securityHeaders } from './server/security-headers';

export { InquiryCounter } from './server/inquiry/counter';

export default {
  async fetch(request, env, context) {
    const answer = await handle(request, env, context);
    const response = new Response(answer.body, answer);
    for (const [name, value] of Object.entries(securityHeaders)) response.headers.set(name, value);
    return response;
  },
} satisfies ExportedHandler<Env>;
