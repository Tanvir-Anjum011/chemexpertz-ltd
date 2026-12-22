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

## In progress
- [ ] Final HTML prototype (local only, never pushed). 2026-12-22: brand orange #FB8136, company profile content, FAQ removed, hero told as a short film in code (stand-in for the AI video in decision 7; Higgsfield had 0 credits), partners section with 37 rolling logos, About section. Stock photos in About us and Products replaced by five looping clips made for the site; official logo redrawn as vector from the profile PDF, in the navbar and footer; dots before section labels removed. A plain flat restyle was tried on 2026-12-22 and rejected by the owner; keep the current design.

## Next
- [ ] Meet the chairman and MD with the prototype; collect corrections and missing facts
- [ ] docs/PROJECT_BRIEF.md: pages, scope, out of scope
- [ ] Choose the tech stack, including how products and content are updated, then write docs/ARCHITECTURE.md
- [ ] docs/DESIGN_SYSTEM.md from the final prototype
- [ ] SECURITY.md. Must cover, and test before launch, these common attacks (owner's checklist, 2026-12-22):
  hidden /admin pages; changing IDs in URLs; API keys or secrets in the browser; .env files in Git;
  open sign-up that grants admin; guessable or brute-forced login codes (rate limits);
  scripts in form fields or names (XSS); uploads that are not real images or PDFs;
  database injection; form spam and repeated submissions (rate limits, bot check);
  tampered values sent from the browser (server re-validates everything).
  Price, payment, coupon and AI-chat attacks only apply if those features are ever added.
- [ ] Break the build into steps and list them here

## Open questions for the owner
- Address: the profile and leaflet both give House-91, Flat-1B, Block-B, Road-04, Banani; the old site's House # 79 (Sikder Plaza) is treated as outdated. Confirm.
- Spelling of "Cabergolin", "Olapatadine HCl" and "Tretinon" in the product list.
- What the 16 "We are worldwide" countries mean (suppliers, principals or customers?).
- Partner logos: shown in the prototype at the owner's request. Before launch, confirm each company's permission, get official logo files (the profile's are only about 100 px wide) and name the flower logo.
- Licences for the profile's stock pictures (cover, map, vials, tablets, cows, glassware) before the public site uses them.
- "Leading" distributor is now used at the owner's request; have something to support it before launch.
