# Deployment

The site is not online yet. The host has not been chosen.

## What the host must offer

- Node.js 22.23.4 or newer, running all the time (basic shared hosting often cannot do this)
- HTTPS and compression (Brotli or gzip)
- A place for secret environment variables

## Steps

1. Create a Resend account and verify the domain there (adds DNS records; do not remove the existing
   email records).
2. On the host, set `RESEND_API_KEY`, `INQUIRY_FROM_EMAIL` and `INQUIRY_TO_EMAIL` (see `.env.example`),
   and `HOST=0.0.0.0`. Most hosts set `PORT` themselves.
3. Build command: `npm ci && npm run build`. Start command: `npm run start`.
4. Put it on a test address first, send a real inquiry and check that it arrives.
   Form posts are accepted on chemexpertz.com; add the test address to `allowedDomains` in
   `astro.config.mjs` while testing.
5. Finish the launch list in `SECURITY.md`.
6. Point the domain to the new host. Keep the old site's settings written down, to be able to go back.

## The proxy in front of the site

It must pass on the `Host` header and set `X-Forwarded-Proto`. It must **replace** `X-Forwarded-For`
with the visitor's address, not add to it; otherwise visitors can get around the per-visitor limit.

## Going back

Deploy the previous commit again. There is no database, so nothing else needs restoring.
