# Phase 4 — Visual and Accessibility QA Review

**Date:** 2026-12-08
**Blueprint phase:** 4 — Editorial Pages and Visual System
**Status:** Complete — owner-confirmed. The owner confirmed that the final browser review meets expectations. The automated quality gate also passed on the final Phase 4 accessibility/content candidate. Light theme and open mobile navigation were separately owner-confirmed earlier and were not repeated.

## Evidence reviewed

The owner supplied screenshots for:

- Desktop Home in English and Indonesian.
- Desktop Projects in English and Indonesian.
- Desktop detail pages for E-commerce Analytics Dashboard and CookNify.
- Desktop About and Contact.
- Mobile Home, Projects, E-commerce Analytics Dashboard detail, About, and Contact.

All supplied screenshots show the dark theme. The owner separately confirms that light theme and the mobile navigation open state have already been tested locally and behave as expected. These are owner-confirmed checks, not independently observed in this review; do not ask the owner to repeat them unless a regression appears.

The owner confirmed on 2026-12-07 that the full `npm run check` passes after applying the latest editorial, accessibility, and case-study content candidate. This is the current owner-verified automated quality gate. The detailed console output for the newer run was not pasted here, so this document records the latest result as a user-confirmed pass without copying exact test counts from the preceding milestone.

## Visual observations

1. The dark visual system is consistent across supplied captures: near-black/navy surfaces, restrained teal accents, strong display typography, monospaced editorial labels, and thin dividers.
2. Desktop layout has clear content widths and generous whitespace. The Home hero provides the primary statement and two paths without depending on a 3D scene.
3. Supplied mobile pages stack cleanly. The captured hero, project listing, project detail introduction, About, and Contact do not show obvious horizontal overflow or overlapping content.
4. Project positioning is correct: E-commerce Analytics Dashboard is featured and CookNify is supporting.
5. Project detail introductions communicate role, status, summary, contribution, technologies, and available links before the long-form body.
6. CookNify is presented as an educational project with independent contributions, not commissioned client work.

## Findings addressed in the current candidate

### P1 — Professional positioning was too abstract

The earlier copy focused on mindset (“Thinking deeply. Building deliberately.”) more than the work being demonstrated.

**Candidate change:** Home and About use the working position “Web Developer focused on frontend engineering and browser-side systems” in both languages. The copy names interfaces, application structure, React/TypeScript, Web Workers, IndexedDB, and independent study cases. Capability, process, and contact copy was made more specific without adding unsupported seniority, employment, client, or production claims.

### P1 — Cover provenance was missing from project cards

The E-commerce Analytics Dashboard cover is conceptual artwork, not a product screenshot.

**Candidate change:** ProjectCard displays the localized `coverKind` caption for illustration and diagram covers. The image link also references its caption with `aria-describedby`, so the provenance is exposed as an accessible description. Product screenshots do not receive a redundant caption.

### P2 — CookNify fallback repeated its title

**Candidate change:** The no-cover tile uses the first project tag, typographic initial, and localized status. The semantic project title remains in the card heading. No fabricated product image was added.

## Case-study content expansion

The current candidate expands both project narratives using the projects' own published repository documentation. The purpose is to move beyond short summaries without inventing outcomes or merging project-wide features with the owner's individual contribution.

### E-commerce Analytics Dashboard

The English and Indonesian case studies now describe the problem hypothesis, prototype scope, event-processing flow, Web Worker generation, incremental projections, indexed read paths, a `useSyncExternalStore`-subscribed progressive read model, first-purchase retention cohorts with Day 1/7/30 repeat-purchase windows, IndexedDB checkpoint/recovery behavior, trade-offs, and limitations. They explicitly state that the data is synthetic, there is no backend or real merchant data, the workflow has not been validated with real users, and no performance figures are claimed.

Content claims were checked against the current repository sources:

- [E-commerce Analytics Dashboard README](https://github.com/wahyukmr/ecommerce-analytics-dashboard/blob/main/README.md) — blob SHA `895a7b9f70b6f8d8c460fc6ae779d6f9ea34b9ea`.
- [E-commerce Analytics Dashboard UI/UX Revamp](https://github.com/wahyukmr/ecommerce-analytics-dashboard/blob/main/UI_UX_REVAMP.md) — blob SHA `720116370f332c74b4316123459e6f886e15900c`.
- [E-commerce Analytics Dashboard Release Hardening Roadmap](https://github.com/wahyukmr/ecommerce-analytics-dashboard/blob/main/RELEASE_HARDENING_ROADMAP.md) — blob SHA `b24931e3368f047f5e3ea0a03cce2c68029a3f6f`. This is used to avoid presenting pending browser/performance work as completed evidence.

### CookNify

The English and Indonesian case studies now explain the educational context, restaurant catalog scope, hash-based navigation, favorites, lazy loading, skeleton loading, offline support through Service Worker and IndexedDB, and the Web Components/Shadow DOM, SCSS, and Webpack implementation approach. A separate contribution section states the owner's independently reported visual design, application-structure, client-side rendering, progressive-loading, and testing work. It explicitly warns that the project-wide feature list is not a claim that every feature was implemented solely by the owner.

The description is grounded in the [CookNify repository README](https://github.com/wahyukmr/CookNify__Catalog-Restaurant/blob/main/README.md) — blob SHA `8c797f7a067d2eac2575415afe0223d282b7c0f6`, together with the contribution information already present in the portfolio's project frontmatter. The project remains identified as educational, not client work; production usage, business impact, measured performance, and validated user outcomes are not claimed.

The E-commerce Analytics Dashboard still uses a concept illustration rather than an asserted product screenshot. No additional product screenshot or diagram has been introduced in this candidate. A real screenshot may be added only when an accurate, current, and shareable image is available.

## Targeted accessibility source review

The current source candidate includes three corrections:

1. **Dark-theme text contrast:** Home and About section labels previously used Tailwind `text-slate-500` against `bg-slate-950` without a dark override. The measured contrast is approximately 4.24:1, below the 4.5:1 WCAG AA threshold for normal text. The candidate adds `dark:text-slate-400` for those labels; the palette contrast is approximately 7.87:1. Light-theme `slate-500` remains unchanged.
2. **Skip-link focus visibility:** the global `:focus-visible` rule provides a teal outline, but the previous `main:focus { outline: none }` overrode it when the skip link focused `main`. The candidate narrows that suppression to `main:focus:not(:focus-visible)`, allowing keyboard-visible focus to remain visible.
3. **Reduced motion:** the candidate disables animations, transitions, and smooth scrolling under `prefers-reduced-motion: reduce`; it also prevents the ProjectCard cover hover scale from transforming the image in that mode.

Source review also confirms that the mobile menu button has an accessible name, `aria-expanded`, and `aria-controls`; Escape closes the menu and returns focus to the menu button. The skip link targets a focusable `main`. This is source-level review, not a claim that keyboard interaction has been tested in a browser.

Focus outline contrast for `#0f766e` is approximately 3.69:1 against the dark page background and 5.23:1 against the light page background, exceeding the 3:1 non-text contrast target for the focus indicator.

## Final browser review and Phase 4 closure

On 2026-12-08, the owner confirmed that the final browser review met expectations. This closes the outstanding Phase 4 review for keyboard/focus, reduced-motion behavior, complete Home and case-study reading flow, and zoom/reflow. The exact checks and evidence classification are recorded in [`phase-4-manual-qa.md`](./phase-4-manual-qa.md).

Light theme and the open mobile-navigation state were separately confirmed by the owner on 2026-12-07. They are not repeated unless a later change introduces a regression.

Netlify Deploy Preview HTTP status, canonical-host validation, sitemap/robots production-domain review, social preview, final contact-link confirmation, and performance measurements remain under **Blueprint Phase 6 — Release Readiness**. The active blueprint phase after Phase 4 closure is **Phase 5 — 3D and Motion Hardening**.

## Contact channel open input

The current Contact page uses GitHub as the public contact channel. A direct email or another professional channel remains unconfirmed. Do not fabricate contact information.

## Phase 4 exit assessment

**Complete — owner-confirmed 2026-12-08.** The owner confirmed that the final browser review met expectations after the final editorial/accessibility/content changes. The owner also confirmed the automated quality gate passed on the Phase 4 accessibility/content baseline. The exact manual checks and evidence classification are recorded in [`phase-4-manual-qa.md`](./phase-4-manual-qa.md).

This closes the Phase 4 exit criterion. The supplied screenshots and owner confirmation support the accepted desktop/mobile hierarchy and primary conversion path. This record does not claim an independently reproduced browser session; browser/version and test recordings were not supplied.

Light theme and the open mobile-navigation state were separately confirmed earlier and are not repeated unless a later change introduces a regression.

Netlify Deploy Preview HTTP status, canonical-host validation, sitemap/robots production-domain review, social previews, final contact-link confirmation, and performance measurement remain under **Blueprint Phase 6 — Release Readiness**. The next active blueprint phase is **Phase 5 — 3D and Motion Hardening**.
