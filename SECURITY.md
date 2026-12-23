# Security

## Reporting a problem

Email elite@chemexpertz.com. Please do not open a public issue.

## How the site is protected

The safest part is what does not exist: no database, no logins, no admin page, no uploads, no payments.

| Attack                                            | Protection                                                                                                             | Tested in                  |
| ------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- | -------------------------- |
| Hidden pages such as `/admin`                     | None exist                                                                                                             | `security.spec.ts`         |
| Changing the address                              | Only public pages exist                                                                                                | `security.spec.ts`         |
| Keys in the browser                               | Keys are read by the server only, when it runs; never built into any file                                              | fake-key build, 2026-12-23 |
| `.env` in Git                                     | Ignored; only the empty `.env.example` is shared                                                                       |                            |
| Scripts typed into the form (XSS)                 | Strict Content Security Policy; `innerHTML` is banned by lint; emails are plain text                                   | both                       |
| Changed values from the browser                   | The server checks every field again                                                                                    | both                       |
| Extra email headers                               | Line breaks are removed from single-line fields                                                                        | `inquiry.test.ts`          |
| Forms from other websites (CSRF)                  | Origin check                                                                                                           | `security.spec.ts`         |
| Spam and floods                                   | Hidden trap field; 5 messages per visitor in 10 minutes; 60 in total per hour; 64 KB limit                             | both                       |
| Site shown inside another site                    | `frame-ancestors 'none'`                                                                                               | `security.spec.ts`         |
| Keeping the server busy                           | Astro's picture resizer is closed; long and odd input is refused quickly; Cloudflare stops floods before they reach us | `security.spec.ts`         |
| False host names, links that lead elsewhere       | Nothing from the request is repeated in a page; no address forwards to another website                                 | `security.spec.ts`         |
| Database injection, fake payments, login guessing | Not possible: these features do not exist                                                                              |                            |

The products a visitor chooses are kept in the browser tab only (`sessionStorage`): names and quantities,
no personal details. The server accepts at most 20 of them, and only names from our own list.

Headers are set in `src/server/security-headers.ts` for every response. Visitors' details are never logged, and
Cloudflare's log keeps our own error messages only. For the limits, the time and the internet address of each
accepted inquiry are kept for one hour after the last one, then deleted.

Also tried by hand on 2026-12-23, with raw connections: 38 odd addresses, 14 forged headers on two host
names and 17 kinds of broken requests. None crashed the server, led to another site or showed technical
details.

Rules follow the OWASP Cheat Sheet Series. Any new login, upload, database or outside script needs a
security review first.

## Known and accepted

- `npm audit` reports 6 warnings, 4 moderate and 2 high (checked 2026-12-23). They come from two packages,
  `css-what` and `domutils`, inside the SVG optimiser (`svgo`) that Astro installs; the other four are the
  packages that depend on them. They are used only while building, on our own pictures. They are not in
  the built site and never handle visitors' data. `npm audit fix` changes nothing, and the forced fix would
  go back two major versions of Astro, so we wait for an update and check again before launch.
- One visitor is one IPv4 address, or one IPv6 network of a home or office. A whole office shares its five
  messages.
- Someone with many addresses could use up the 60 messages per hour. The form then asks visitors to write to
  the email address instead, until the hour is over.

## Before launch

- [ ] Add Cloudflare Turnstile or similar if test inquiries attract bots (needs an account and keys)
- [ ] Set the secrets on the host, never in Git; use a Resend key that can only send
- [ ] Let Resend add its own DNS records for sending; leave the existing Google email records as they are
- [ ] Turn on two-step login for GitHub, the host, the domain and Resend
- [ ] Publish a privacy notice: the form collects names and email addresses
- [ ] Run `npm run audit` and `npm run verify` again
- [ ] Test the live headers at https://securityheaders.com

## Regularly

Once a month: `npm outdated`, `npm run audit`, update, `npm run verify`.
