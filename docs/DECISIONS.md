# Decisions

Settled decisions. Do not reopen them unless the owner asks.
Add new ones at the bottom: date, decision, reason.

1. **2026-12-11 — Start from zero.** The old site was deleted; it held fake
   statistics, testimonials and copied text. Only facts in
   docs/COMPANY_FACTS.md may be used.
2. **2026-12-11 — Company name is "Chemexpertz Ltd."** Spelling confirmed by
   the owner.
3. **2026-12-11 — Chemexpertz is a distributor, not a manufacturer.** No
   CDMO, manufacturing, GMP or lab claims anywhere on the site.
4. **2026-12-11 — Security comes first.** Security, correctness and real
   facts take priority over polish of docs and wording; the owner fixes
   minor wording at the end.
5. **2026-12-14 — The HTML prototype stays local.** It is a private design
   sketch on its own branch and is never pushed to GitHub. Only the real
   site goes to `main`.
6. **2026-12-11 — No Claude attribution.** Commits and pull requests show
   only the owner as author; no "Co-Authored-By: Claude" lines.
7. **2026-12-14 — Home hero uses an AI-generated background video.** It must
   stay abstract (molecules, light, liquid, powder): no labs, factories,
   people, packaging, labels or text. Built as a short, compressed, muted
   loop with a still image first, a pause button and a still-only version
   for reduced motion.
8. **2026-12-14 — Build from the prototype, refine later.** Colours, fonts,
   buttons and content must be easy to change after launch (central design
   tokens, reusable components, content separate from layout).
9. **2026-12-14 — Products and content must be easy to update after
   launch.** The method is chosen together with the tech stack.
10. **2026-12-14 — One session per step.** Each step is done in a fresh
    session, committed, and recorded in docs/PROGRESS.md. Chats are
    temporary; the repository is the memory.
11. **2026-12-22 — Brand colour is orange #FB8136.** Chosen by the owner
    (replacing the profile's #F15A24), with its family: soft peach #FEE2CF,
    warm off-white #F7F5F2 and charcoal #2B2A2C. Small text uses the deeper
    #99542B so it meets WCAG AA; the pure orange is for shapes, icons and
    accents, never for small text or white text on it.
12. **2026-12-22 — Company assets stay local.** chemexpertz-assets/ (profile,
    leaflet, video) is ignored by Git and never pushed.
13. **2026-12-22 — The site shows the partners.** A rolling logo section
    follows the hero. Before the public launch each company's permission and
    an official logo file are needed (see docs/PROGRESS.md).
