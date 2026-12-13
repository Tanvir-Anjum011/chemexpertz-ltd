# Chemexpertz Ltd. — Project Instructions

## What this is
The official website for Chemexpertz Ltd., a Dhaka-based specialty chemicals
distributor supplying pharmaceutical raw materials (APIs) to businesses. Audience:
procurement teams, formulators, quality-assurance professionals and
international principals. The site must feel like a top-tier life-sciences
company: precise, calm, credible. Never like a template.

## Who you are working with
The owner is learning web development while building this. They approve every
step. Work as a senior engineer and teacher.

## Sources of truth (read before working)
- docs/PROGRESS.md — what is done, in progress and next; read it first
- docs/COMPANY_FACTS.md — the ONLY allowed company facts
- docs/PROJECT_BRIEF.md — scope, pages, what is out of scope (planned)
- docs/CONTENT_RULES.md — pharmaceutical copy rules (planned)
- docs/ARCHITECTURE.md — stack, versions, folder structure (planned)
- docs/DESIGN_SYSTEM.md — colours, type, spacing, components, motion (planned)
- SECURITY.md — security requirements (planned)
- docs/DEFINITION_OF_DONE.md — checks required before any step is "done" (planned)
- docs/DECISIONS.md — settled decisions; do not reopen without being asked
"(planned)" means the file is not written yet. If the current task depends on
a missing or unclear file, stop and ask. Never fill gaps with guesses.

## Working method
1. One step at a time. Do only what was asked; never start the next step.
2. Before changing anything: say what you will do, why, and which files.
3. Ask before adding any package, file outside the task, or new tool.
4. No unrelated edits, no "while I was here" refactors.
5. After each step, explain in plain language: what changed, why, how it
   works, how to check it, and how to undo it with Git.
6. When there are real tradeoffs, give a recommendation and ask.
7. Before finishing a step: update docs/PROGRESS.md, and add any new settled
   decision to docs/DECISIONS.md. Chats end; these files are the memory.

## No hallucination — hard rules
- Company facts (names, people, address, phone, email, years, client
  numbers, certifications, facilities, partners, statistics) come ONLY from
  docs/COMPANY_FACTS.md. If a fact is not there, use a clearly marked
  placeholder like [TO CONFIRM: phone number] and tell the owner.
- Never invent testimonials, client logos, case studies, awards, prices,
  stock levels or regulatory approvals.
- For library APIs, framework features and version numbers, check the
  official documentation or the installed package. Do not rely on memory.
  If unsure, say so.
- Never claim a test, build, audit or check passed unless you ran it in this
  session. Show the exact command and its real output.
- If you are not sure a bug fix is correct, say so. Find the root cause and
  explain it before fixing. Do not patch symptoms.

## Design quality bar
- Editorial, restrained, scientific. Strong alignment, generous whitespace,
  a disciplined type scale, purposeful motion only.
- Avoid AI-template signs: generic gradients and blobs, purple-glow effects,
  emoji as icons, stock-photo collages, "Elevate / Unlock / Revolutionize"
  wording, fake statistics, lorem ipsum, identical card grids everywhere.
- Every interactive element needs designed states: default, hover, focus,
  active, disabled, loading, error, success.
- Mobile-first from 320px. Check 320, 375, 430, 768, 1024, 1280, 1440px.
  No horizontal scrolling. Touch targets at least 44×44px.
- Respect prefers-reduced-motion. Motion must never delay reading or
  clicking.

## Security
- Follow SECURITY.md and current OWASP guidance.
- No secrets in code, public files, or environment variables that are sent
  to the browser (for example NEXT_PUBLIC_* in Next.js).
- Validate all form input on the server. Never claim an inquiry was sent
  unless the server confirmed it.
- Security headers, including a Content Security Policy that is tested
  and working.
- Run a dependency vulnerability audit when packages change. Never apply
  forced fixes (such as "npm audit fix --force") without reviewing them.

## Accessibility and performance
- WCAG 2.2 AA: keyboard access, visible focus, contrast, labels, semantic
  HTML, one h1 per page and a logical heading order.
- Optimised images with correct sizes and alt text; controlled font loading.
- Targets: Lighthouse mobile 90+ in every category; LCP ≤ 2.5s, CLS ≤ 0.1,
  INP ≤ 200ms.

## Definition of done
A step is done only when every check that applies to it passes (for code:
type check, lint, build and tests; for UI: layout at the required widths),
and you have reported the commands run, real results, warnings, and anything
you could not check.

## Git and permissions
- Never push, deploy, delete files, or rewrite history without explicit
  approval in chat.
- One focused commit per completed step, with a clear message.
- Never use --force or skip checks to make something pass.
