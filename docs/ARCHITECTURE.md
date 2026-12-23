# Architecture

## Stack

| Part      | Choice                                        | Reason                                                            |
| --------- | --------------------------------------------- | ----------------------------------------------------------------- |
| Framework | Astro 7, TypeScript 6 (strictest settings)    | Pages are built in advance; JavaScript only where something moves |
| Styles    | Plain CSS with design tokens                  | The design is custom; no styling framework to download            |
| Motion    | Own small modules (canvas and Web Animations) | No animation library to download                                  |
| Content   | YAML files checked by a schema                | Easy to edit; mistakes stop the build                             |
| Form      | One server endpoint, email through Resend     | No database to protect                                            |
| Server    | Cloudflare Workers, through Astro's adapter   | Free, fast in Bangladesh, no server to look after                 |
| Tests     | Vitest, Playwright, axe                       | Logic, real browser, accessibility                                |

Exact versions are fixed in `package-lock.json`. TypeScript stays on version 6 until Astro's checker
and typescript-eslint support version 7.

## Folders

```
cloudflare.config.ts    how the site runs on Cloudflare
public/                 files served as they are: icon, robots.txt, social image
src/
  assets/               pictures and clips, optimised at build time; bottles/ holds the layers of each bottle
  components/
    layout/             header with search, footer, back to top
    sections/           one file per section of the home page
    products/           bottle, product row, details, full list
    ui/                 small shared parts: button, icon, logo
  config/               company details, menu
  content/              products, services, partners (YAML)
  layouts/              the frame around every page
  lib/                  shared helpers without side effects
  pages/                one file per address; pages/api/ is the only server code path;
                        products.json.ts is the list of names for the search
  scripts/              browser behaviour, one file per feature; arrival.js runs before the page is drawn
    bottles/            one moving bottle, its label, the film of clusters, sharpness
    hero/               the hero: the row of bottles, the camera, the words that go with it
  worker.ts             the part that runs on Cloudflare: the form and unknown addresses
  server/inquiry/       form rules: size, validation, limits and their counter, email
  server/security-headers.ts  the headers of every page and answer
  server/not-found.ts   closes Astro's picture resizer, which the site does not need
  styles/               tokens first, then one file per section
tests/unit/             logic, and a check of all content against docs/COMPANY_FACTS.md
tests/e2e/              the built site in a browser: hero, screens, motion, behaviour (site), attacks (security)
```

## How a page is made

`src/content/*.yaml` → checked by `src/content.config.ts` → read through `src/lib/content.ts` →
components → finished HTML in `.cloudflare/output/`. The build also writes the `_headers` file there.

## How the hero works

Every bottle is a set of rendered layers: the stopper, the glass with its liquid at seven slopes, and twelve
moments of the closure lifting off. `hero/scene.ts` only sets goals on a timeline; the camera, the row and the
liquid follow like things with weight. The clusters are a small film that is laid over and takes the colour of
the bottle. If a picture is missing, the bottle stays closed and the title and buttons still work.

The pictures and films were made on the owner's Mac with a small renderer written for this site. Its sources are
in `chemexpertz-assets/render-studio/`, which stays out of Git.

## How an inquiry travels

1. Chosen products wait in `src/scripts/inquiry-list.ts`. They stay in the visitor's browser tab and
   disappear when it closes.
2. `src/scripts/contact-form.ts` lists them, does quick checks and sends the form.
3. Astro refuses forms from other websites; `src/server/inquiry/read-form.ts` stops reading after 64 KB.
4. `src/server/inquiry/handle.ts` checks the bot trap, validates every field and applies the limits. `counter.ts`
   counts for the whole site: Cloudflare runs our code in many places, but this counter exists only once.
5. `email.ts` sends plain text through Resend.
6. The visitor sees success only when Resend confirmed it. The inquiry itself is never stored.

## Rules for new code

- A file does one job. Browser code never imports from `src/server/`.
- Content and company facts never sit inside scripts.
- No inline styles or scripts: the security policy blocks them.
- Everything that moves asks `src/scripts/motion.ts` first.

## Browser tests

`npm run test:e2e` starts the built site twice in Cloudflare's own runtime: once without email, and once with a
pretend email service (`tests/e2e/server.mjs`), so sending is tested without sending anything. To run parts at the same time, give each its own port:
`E2E_PORT=4700 npx playwright test tests/e2e/motion.spec.ts`.

`npm run test:browsers` runs everything in Chrome, Firefox and WebKit, the engine of Safari. Install the last two
once with `npx playwright install firefox webkit`.

## Later options

- **Editing without code:** connect a CMS such as Sanity in `src/lib/content.ts`; pages stay the same.
