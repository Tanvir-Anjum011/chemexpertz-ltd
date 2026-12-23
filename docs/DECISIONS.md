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
14. **2026-12-22 — The site is built with Astro.** Pages are made in advance
    and load fast; no login or database to attack. Details in
    docs/ARCHITECTURE.md.
15. **2026-12-22 — The host is chosen later.** The site runs on any host with
    Node.js; the owner already has the domain.
16. **2026-12-23 — Products are edited in YAML files.** A content editor
    (CMS) is added only if someone non-technical must make changes.
17. **2026-12-23 — The form uses one plain endpoint instead of Astro
    Actions.** It also works when JavaScript is off.
18. **2026-12-23 — Build first, refine later.** Version 1 follows the
    prototype; design changes now happen in the real site.
19. **2026-12-23 — The navigation bar is orange #F36F21.** Chosen by the
    owner. The logo keeps its official colours on a white plate, because it
    would disappear on the orange. The brand colour elsewhere stays #FB8136.
20. **2026-12-23 — The worldwide picture is an animated map.** Drawn from
    Natural Earth data (public domain), with routes from Dhaka to the 16
    countries of the company profile. It replaces the profile's stock map.
21. **2026-12-23 — Buyers find products first.** The hero has a product
    search as its main action, and every product name opens its own page.
22. **2026-12-23 — "Send an inquiry" replaces "Book a meeting".** The form
    has no date or time. One inquiry can hold up to 20 products, each with a
    quantity, plus phone, destination country and a wish for samples.
23. **2026-12-23 — Phones get a bottom bar (Call, Send inquiry)** and folded
    product groups. Footer contact details are left out on the phone home
    page, because the contact section above shows them.
24. **2026-12-23 — Buttons swap colours on hover, cards are glass.** Asked
    for by the owner, with a glass contact form as the example. The form lies
    partly over the orange panel. Every text was measured to stay readable.
25. **2026-12-23 — The logo stands free, without a box.** White on the orange
    bar, orange and white on dark. Replaces the white plate of decision 19.
26. **2026-12-23 — Product pages fill the screen and have no footer.** Asked
    for by the owner. The vial opens under the pointer or after a tap; arrows
    lead to the next product.
27. **2026-12-23 — The map is a dark card of dots that lights up whole
    countries,** as in the company profile. Countries are buttons.
28. **2026-12-23 — Cards share one frame: a hairline with copper light in two
    corners.** The map and the footer are dark cards.
29. **2026-12-23 — Partner logos rest, then glide on by one card,** so they
    can be read. They were redrawn sharper from the profile's small picture;
    official files are still needed before launch.
30. **2026-12-23 — Astro's picture resizer is closed in the finished site.**
    It let anyone keep the server busy, and all pictures are made in advance.
31. **2026-12-23 — The navigation bar has a white curve with the official
    logo.** The owner's choice (sketch number 6). It replaces the white logo of
    decision 25; the orange stays #F36F21.
32. **2026-12-23 — Partner logos roll without stopping.** They slow down when
    pointed at and stop only with the pause button. Resting between moves
    (decision 29) looked as if they were stuck.
33. **2026-12-23 — Pages open with a short animation,** and sections glide
    into place while scrolling. Asked for by the owner.
34. **2026-12-23 — The hero shows realistic bottles that open,** in the style of the
    owner's video. The pictures were rendered for this site; the brand, person and
    health claims of the video were not copied. Replaces the drawn vials.
35. **2026-12-23 — The search lives in the navigation bar** on every page and
    opens from its icon. Replaces the search field in the hero (decision 21).
36. **2026-12-23 — The Managing Director's message stands directly below the hero,**
    beside four facts. The owner asked to keep it and place it better.
37. **2026-12-23 — Buttons are glass capsules that fill with liquid.** Asked for by
    the owner. Replaces the plain colour swap of decision 24.
38. **2026-12-23 — Cod Liver Oil joined the hero bottles** in place of Rabeprazole
    Sodium Pellets, so one bottle shows a natural colour. The others are marked as
    illustrations.
39. **2026-12-23 — Smooth before sharp.** A computer that cannot keep up draws the hero
    with fewer pixels; where that does not help, it stays sharp.
40. **2026-12-23 — The site is hosted on Cloudflare's free plan,** first at a free
    address, later at the company domain. Chosen by the owner. The domain already uses
    Cloudflare, and its data centre in Dhaka answers visitors in Bangladesh. Replaces
    the Node server; the last version with it is commit 106be2d.
41. **2026-12-23 — The form's limits are counted in one place for the whole site**
    (a Durable Object), because Cloudflare runs our code in many places at once.
42. **2026-12-23 — Every page has one address without a slash at the end.** The others
    forward to it.
