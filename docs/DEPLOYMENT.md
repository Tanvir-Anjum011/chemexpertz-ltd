# Deployment

The site runs on **Cloudflare Workers, free plan** (decision 40). Finished pages and pictures are sent by Cloudflare
from the data centre nearest to the visitor. Only the contact form runs code.

## Put a new version online

```bash
npm run verify
npm run deploy
```

The first command runs every check; publish only when it passes. The second needs a Cloudflare login on this
computer, once: `npx cf auth login`.

The site is online at **https://chemexpertz.chemexpertz.workers.dev** since 2026-12-23. The second `chemexpertz` is the
name of the Cloudflare account; it can be changed in the dashboard under Workers & Pages, "Subdomain".

Search engines are told not to list the free address (`X-Robots-Tag: noindex`). The company domain has no such rule.

## Email for the form

Until this is done, the form says that nothing was sent and shows the email address.

1. Create a Resend account and verify a domain there. It asks for new DNS records; the company's mailboxes run on
   Google, so **never change or remove the existing MX, SPF and DMARC records**.
2. Copy `.env.example` to `.env` and fill it in. Use a key that can only send.
3. Publish it once with the secrets: `npx cf deploy --secrets-file .env`. Cloudflare keeps them for later versions.
4. Send a real inquiry and check that it arrives.

## Connect the company domain

`chemexpertz.com` already uses Cloudflare's name servers. The site must be in the **same Cloudflare account** as the
domain. It was published from the owner's own account, which does not hold the domain: find out who can log in to
the other one, then log in there and publish again.

1. Finish the launch list in `SECURITY.md`.
2. Write down the current DNS records of `chemexpertz.com` and `www`, to be able to go back to the old website.
3. Turn off "Email Address Obfuscation" and "Rocket Loader" for the domain in Cloudflare: both change our pages and
   add scripts. Turn on "Always Use HTTPS" and set the minimum TLS version to 1.2.
4. Add `domains: ['www.chemexpertz.com', 'chemexpertz.com']` in `cloudflare.config.ts` and publish.
5. Check both addresses, the form, and that company email still arrives.

## Going back

Cloudflare keeps earlier versions: dashboard, Workers & Pages, chemexpertz, Deployments. Or publish an older commit
again. There is no database, so nothing else needs restoring.

## Limits of the free plan

100,000 requests a day for the form; pages and pictures do not count. When they are used up, the form stops until
midnight UTC and the pages stay online.
