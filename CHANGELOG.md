# Changelog

## 2026-12-12 — Google Search Console HTML verification tag added

- Added the owner-provided `google-site-verification` meta tag to the shared document `<head>`, including the prerendered root `/` document.
- Added static-output and deployment-verifier assertions requiring the exact tag exactly once inside the root `<head>`.
- Updated Phase 6 Search Console and baseline documentation.
- Still required: build/deploy this patch, rerun the Deploy Preview verifier, then complete ownership verification and sitemap submission in Google Search Console.

## 2026-12-12 — Phase 6 live Deploy Preview verification passed

- Owner-run `npm run check` passed on Node.js 24.22.1 / npm 11.19.1: 27 unit tests, typecheck, ESLint, Prettier, client/server build, 13 prerenders, and static-output verification.
- Owner-run `npm run verify:deployment` against `https://6b1cdee27ddda3b8930f128b--wahyukmr.netlify.app` returned 303 passed, 0 warnings, 0 failures.
- Confirmed deployed EN/ID routes, production canonicals/hreflang, localized metadata, robots/sitemap, Upwork-aware Home/Contact, HTTP 404 behavior, security/cache headers, and Brotli delivery.
- Audited project destinations: both GitHub repositories are public and not archived; CookNify demo responds with its expected page title; E-commerce Analytics Dashboard has no public demo URL by design.
- Added Search Console setup guidance and an external-link audit. Production-origin smoke check, Search Console ownership/indexing, Upwork acceptance of the exact `.app` hostname, social preview image, and final release/rollback remain open.

## 2026-12-11 — Phase 6 deployment verification tooling

- Added `npm run verify:deployment -- --url <origin>` to validate a deployed preview against the canonical production origin.
- Added checks for deployed HTML metadata, canonical/hreflang, robots/sitemap, HTTP 404 behavior, security/cache headers, and contact guidance on Home/Contact.
- Added a dedicated Phase 6 deployment verification guide and updated the project context/baseline.
- The verifier is syntax-checked and fixture-tested; a live Netlify preview and full project quality gate remain pending.

## 2026-12-11 — Phase 6 release-readiness source milestone 1

- Confirmed canonical production origin `https://wahyukmr.netlify.app`; Netlify `URL` is validated against it and local builds default to it.
- Removed `googlebot=notranslate` for the bilingual EN/ID site.
- Added consistent localized Open Graph/Twitter text metadata and canonical `og:url` across indexable routes.
- Deferred the default social preview image until real project screenshots are ready; the current dashboard concept illustration is not used as an OG image.
- Replaced GitHub as a direct contact route in both the Home CTA and Contact page with Upwork-aware pre-contract communication guidance; neither page publishes direct contact-channel details.
- Added baseline Netlify security headers and robots/sitemap revalidation cache rules; public fonts with stable filenames now revalidate instead of receiving immutable caching.
- Extended static-output verification for the production origin, social metadata, and contact policy on both Home and Contact routes.
- Updated the authoritative blueprint to remove stale pre-ADR routing, content-parser, test-runner, and ThemeProvider notes.
- Recorded Upwork portfolio-link caveats: some hosting domains, including certain `.app` domains, may not be accepted; linked sites must be reviewed for contact details.

All notable changes to this project will be documented in this file.

## [Unreleased]

### Verified

- Owner confirmed the Phase 5 full quality gate and 3D functional behavior checks passed on 2026-12-08; the desktop hero screenshot was reviewed.
- Accepted ADR-013 for the lazy procedural hero sculpture.
- Recorded the production build observation: the lazy `HeroSceneCanvas` chunk is 919.79 kB minified / 242.95 kB gzip. Runtime/performance profiling remains open; no chunk warning threshold was raised.

### Added

- Began Blueprint Phase 5 with a procedurally generated, lazily loaded hero sculpture and a persistent static SVG fallback.
- Added an explicit WebGL context-loss fallback and demand-rendered Canvas configuration.
- Added Phase 5 implementation notes, a Phase 5 manual verification checklist, and proposed ADR-013 for owner review.
- Added a legacy asset archive README to document why unused 3D files were retained outside the public directory.
- Added static-output verification as part of the build command.
- Added native Node test-runner coverage for project content parsing and URL safety.
- Added a cross-phase browser and deployment QA checklist, with phase ordering governed by the implementation blueprint.

### Changed

- Recorded Phase 4 as complete based on the owner's 2026-12-08 confirmation that the final browser review met expectations and the prior owner-confirmed quality gate.
- Updated the project context, current baseline, architecture, QA checklist, Phase 4 visual QA, and manual QA status to identify Phase 5 as the active blueprint phase.
- Added a lazily loaded R3F hero scene in the secondary hero column; the primary identity copy and navigation remain independent of WebGL.
- Archived 24 unreferenced legacy 3D model/texture/video files outside `public/` to remove them from the static deployment while preserving provenance.
- Clarified bilingual Home/About positioning around frontend engineering and browser-side systems.
- Added illustration/diagram provenance captions to project cards and replaced the no-cover repeated-title tile with a typographic monogram.
- Made capability, process, and contact copy more specific to the implementation evidence in the published study cases.
- Improved dark-theme contrast for editorial section labels, preserved keyboard-visible focus on the skip-link target, and disabled nonessential project-card motion when reduced motion is requested.
- Connected non-screenshot project cover captions to their image links for assistive technology.
- Expanded both localized case studies with repository-grounded architecture, project scope, technical decisions, trade-offs, contribution boundaries, and explicit validation/performance limitations.
- Recorded source repository URLs and blob SHAs for the case-study claims in Phase 4 QA documentation.
- Aligned project positioning so E-commerce Analytics Dashboard is featured and CookNify is supporting in both locales.
- Expanded project cards and case-study headers to communicate role, status, and contribution.
- Completed the Home content sequence with evidence-based capabilities, building principles, and a clear Contact path.
- Moved the analytics dashboard illustration into its matching project folder and labeled it as illustrative artwork, not a product screenshot.
- Enforced full static prerendering for root, localized content routes, and all published project details.
- Replaced the HTTP 200 SPA catch-all with a static custom 404 strategy.
- Centralized the canonical site origin and generated locale-aware sitemap/robots metadata from the configured site URL.
- Replaced the hand-written project frontmatter parser with YAML parsing and strict Zod validation.
- Constrained Markdown rendering by escaping raw HTML and rejecting unsafe link/image protocols.
- Pinned Node.js and npm consistently across local tooling, CI, and Netlify.
- Added a toolchain guard that rejects mismatched Node/npm versions before install, check, and build.
- Added an authoritative project context handoff and aligned repository documentation with the agreed implementation blueprint.

## 2026-12-10 — Phase 5 closure and Phase 6 kickoff

- Recorded owner-observed Netlify Brotli transfer (~230 kB for a 920 kB hero scene resource), CPU 4×/6× idle traces, and mobile/coarse-pointer SVG fallback.
- Closed Blueprint Phase 5 without a renderer refactor; no numeric performance budget or physical-device guarantee is claimed.
- Added a Phase 6 release-readiness audit covering canonical origin, social metadata, contact links, deployed HTTP behavior, security headers, and performance follow-ups.
- Flagged eager client-side Markdown/YAML/Zod/Marked processing in the `projects` module as a separate Phase 6 performance investigation.

## 2026-12-11 — Phase 6 deployment verification tooling

### Added

- Added `scripts/verify-deployment.mjs` and `npm run verify:deployment -- --url <origin>` to validate a Netlify Deploy Preview against the production canonical origin.
- Added `docs/phase-6-deployment-verification.md` with run instructions, scope, known limitations, and release interpretation.

### Changed

- Expanded Phase 6 project context, current baseline, release-readiness checklist, and README to document the deploy-verification workflow.
- Kept social preview image creation deferred until genuine project screenshots are available.

### Verification

- Script syntax and CLI help passed.
- Controlled HTTP fixture test: 303 assertions passed, 0 warnings, 0 failures.
- Live Netlify verification and full owner-side quality gate remain pending.

## 2026-12-12 — Phase 6 static-output verifier correction

- Fixed order-sensitive canonical/hreflang/Open Graph URL assertions in the static-output verifier by parsing HTML tag attributes.
- Added focused tests for React HTML attribute serialization order.
- No application SEO metadata or canonical URL behavior changed.
- Awaiting owner-run `npm run check` before accepting the correction.
