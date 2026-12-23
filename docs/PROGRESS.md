# Progress

Read this first in every new session. Update it before finishing a step.
Keep it short: one line per item, newest last. Dates are YYYY-MM-DD.

## Done
- [x] Repository created, private, on GitHub (2026-12-11)
- [x] Project rules: CLAUDE.md (2026-12-11)
- [x] Design and testing skills added in .claude/skills (2026-12-11)
- [x] Company facts register: docs/COMPANY_FACTS.md, with the 57-product leaflet list (2026-12-14)
- [x] Progress and decision logs: docs/PROGRESS.md, docs/DECISIONS.md (2026-12-14)
- [x] Company facts updated from the company profile: contact, emails, vision, mission, services, 64 APIs with monograph and origin, packaging, dairy and textile products (2026-12-22)
- [x] chemexpertz-assets/ (profile, leaflet, video) kept on the Mac only and ignored by Git (2026-12-22)
- [x] Tech stack chosen: Astro, TypeScript, plain CSS, Node server, Resend (2026-12-22)
- [x] Version 1 of the real site built from the prototype: home page, 64 product pages, inquiry form, tests, security headers, documents (2026-12-23)
- [x] First owner changes: headline in two lines, partners heading centred, animated world map, orange navigation bar (2026-12-23)
- [x] Ten usability improvements: hero search, 88 product pages, several products per inquiry, fuller form, phone bar, folded groups, About in the menu, no "Step" labels, no repeated picture or slogan, larger small text (2026-12-23)
- [x] Alternate hover colours on all buttons and glass cards (2026-12-23)
- [x] Modern redesign asked for by the owner: full-screen product pages with an opening vial, fact cards, contact on one screen, dark dotted map, free-standing logo and new footer, clearer partner logos, new card borders; every fact checked, attack tests extended (2026-12-23)
- [x] Navigation bar with a white curve and the official logo (owner's choice), partner logos that roll by themselves, opening animations (2026-12-23)
- [x] Realistic hero and glass redesign asked for by the owner: rendered bottles, search in the navigation bar, liquid-filling buttons, clean contact edge, new films, smooth on slow computers, tests for three browsers (2026-12-23)
- [x] Site moved to Cloudflare Workers: headers file, form limits in one place, all browser tests in Cloudflare's own runtime (2026-12-23)
- [x] Online at the free address https://chemexpertz.chemexpertz.workers.dev, tested there in three browsers and with the attack list (2026-12-23)
- [x] Hero buttons centred in their card on phones (2026-12-23)

## In progress
- [ ] Owner reviews version 1 (`npm run dev`) and lists the changes wanted
- The HTML prototype stays local as the design reference; new work happens in the real site.

## Next
- [ ] Meet the chairman and MD with the site; collect corrections and missing facts
- [ ] Connect chemexpertz.com (docs/DEPLOYMENT.md); find out who can log in to the domain's Cloudflare account
- [ ] Set up Resend and test a real inquiry; until then the form says nothing was sent
- [ ] Finish the launch list in SECURITY.md, including a privacy notice

## Open questions for the owner
- Address: the profile and leaflet both give House-91, Flat-1B, Block-B, Road-04, Banani; the old site's House # 79 (Sikder Plaza) is treated as outdated. Confirm.
- Spelling of "Cabergolin", "Olapatadine HCl" and "Tretinon" in the product list.
- What the 16 "We are worldwide" countries mean (suppliers, principals or customers?).
- Partner logos: shown in the prototype at the owner's request. Before launch, confirm each company's permission, get official logo files (ours are sharpened copies of the profile's, which are only about 100 px wide) and name the flower logo.
- Licences for the profile's stock pictures (cover, vials, tablets, cows, glassware) before the public site uses them.
- "Leading" distributor is now used at the owner's request; have something to support it before launch.
- Which hosting was bought with the domain, and does it run Node.js?
- Which address should receive inquiries: elite@chemexpertz.com?
- Does the Managing Director's message stay in the hero, or move to About? It competes with the headline.
- Are the two mobile numbers on WhatsApp? A WhatsApp button could then be added.
