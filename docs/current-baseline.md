# Portfolio Terkini — Current Implementation Baseline

**Updated:** 2026-12-12 \
**Owner-accepted Phase 4 baseline:** `PORTFOLIO_TERKINI_2026-12-07_PHASE4_ACCESSIBILITY_CONTENT_CANDIDATE.zip` \
**Current source baseline:** `PORTFOLIO_TERKINI_2026-12-12_PHASE6_GSC_VERIFICATION_TAG_CANDIDATE.zip` \
**Current work:** Blueprint Phase 6 — Release Readiness \
**Status:** Phase 5 accepted as complete on 2026-12-10. Phase 6 is active; owner-run local quality gate and live Deploy Preview verification passed on 2026-12-12. The owner-provided Google Search Console meta tag is now in source; a fresh build/deploy verification remains.

## 1. Confirmed Phase 4 baseline

The owner confirmed that the complete `npm run check` passed on the Phase 4 accessibility/content baseline. On 2026-12-08, the owner also confirmed that the outstanding browser review met expectations. Phase 4 is closed. Details and evidence classification are in `phase-4-manual-qa.md`.

The owner separately confirmed that light theme and the open mobile navigation work as expected; those checks should not be repeated unless a regression appears.

Toolchain remains Node.js `24.22.1` and npm `11.19.1`. ZIP files do not include `.git`, so branch, HEAD, and uncommitted working-tree state remain unknown.

## 2. Implemented product and architecture baseline

- React 19.3.x, TypeScript 6.0.x strict, React Router 8.5.x Framework Mode, Vite 8.4.x, Tailwind CSS 4.3.x, Netlify static hosting.
- React Router `ssr: false`; root `/` and all canonical EN/ID routes, including published project details, are prerendered at build time.
- Unknown direct URLs use static `404.html`; no catch-all status-200 SPA rewrite is present. The generated `__spa-fallback.html` is not a public success endpoint.
- Root language selection checks valid `preferred_lang`, then browser language, then English; manual EN/ID links remain available without JavaScript.
- Theme preference is managed by the root ThemeProvider (`light`, `dark`, `system`) and initialized before hydration.
- Localized Markdown frontmatter is parsed through YAML and validated with strict Zod schema; Marked renders through a constrained renderer.
- E-commerce Analytics Dashboard is the only featured project; CookNify is supporting. Both localized case studies document role, contribution, status, limits, and cover provenance.
- Canonical production origin is `https://wahyukmr.netlify.app`; Netlify `URL` is checked against it, and local builds default to it. Canonical links, hreflang, `og:url`, sitemap, and robots share this origin.
- Indexable pages emit localized Open Graph/Twitter title and description. Social preview images are deferred until real project screenshots are supplied; the current dashboard illustration is not used as an OG image.
- Home and Contact pages publish no personal contact details and direct Upwork pre-contract inquiries to Upwork Messages.
- Netlify configuration sets baseline security/cache headers; fingerprinted Vite assets are immutable, while stable-name public fonts and SEO metadata revalidate. Owner-run Deploy Preview verification confirmed the deployed header/cache behavior; production-origin smoke check remains.

## 3. Phase 4 closure

Phase 4 — Editorial Pages and Visual System is complete based on owner-confirmed automated quality gate and browser review. The core portfolio pages communicate professional identity, selected work, evidence-based capabilities, working principles, and a contact path. The responsive hierarchy is accepted by the owner. See `phase-4-manual-qa.md` and `phase-4-visual-qa.md`.

## 4. Phase 5 owner-verified implementation baseline

The latest source candidate adds a single decorative 3D hero sculpture, using procedural Three.js geometry rather than loading the legacy GLB/FBX assets.

- `app/components/three/HeroVisual.tsx`: client-side eligibility, IntersectionObserver gate, lazy import, error boundary, and static SVG fallback.
- `app/components/three/HeroSceneCanvas.tsx`: R3F Canvas and procedural signal sculpture.
- Home places the visual in the hero's secondary column. Primary identity copy and navigation are unchanged and remain independent from WebGL.
- Canvas eligibility requires a viewport at least `64rem` wide, a fine pointer, and `prefers-reduced-motion: no-preference`. Other environments keep the SVG fallback.
- Canvas renders on demand with DPR capped at `1.25`, low-power preference, no shadows, no drawing-buffer preservation, no `useFrame`, and no preload.
- Renderer errors and WebGL context loss retain/switch to the SVG fallback.
- Twenty-four unreferenced legacy 3D model/texture/video files totaling 8.47 MiB were moved from `public/` into `archive/legacy-3d-assets/`. They are retained in the repository but no longer copied to public build output.

**Status:** Phase 5 accepted on 2026-12-10 based on owner-confirmed quality gate and browser behavior. Netlify Deploy Preview returned `Content-Encoding: br`, approximately 230 kB transferred for a 920 kB resource. Idle traces under CPU 4× and 6× showed almost no recurring application scripting on the Main track. Mobile emulation at 393 × 852 used the static SVG and did not mount Canvas. A CPU 4× initialization trace exposed a separate page-startup/content parsing cost in the `projects` chunk; this is carried into Phase 6. See `phase-5-performance-review.md` for evidence and limitations.

## 5. Verification ledger

| Check                                      | Phase 4 baseline     | Phase 5 candidate                                                                              |
| ------------------------------------------ | -------------------- | ---------------------------------------------------------------------------------------------- |
| Toolchain enforcement                      | Owner-confirmed pass | Owner-confirmed pass                                                                           |
| Typecheck                                  | Owner-confirmed pass | Owner-confirmed pass                                                                           |
| Unit tests                                 | Owner-confirmed pass | 20 passed, owner-confirmed                                                                     |
| ESLint / Prettier                          | Owner-confirmed pass | Owner-confirmed pass                                                                           |
| Production build / static output           | Owner-confirmed pass | Owner-confirmed pass; 13 routes verified                                                       |
| Phase 4 browser QA                         | Owner-confirmed pass | Not applicable                                                                                 |
| WebGL desktop visual                       | Not applicable       | Owner-confirmed; screenshot reviewed                                                           |
| Mobile/coarse-pointer static fallback      | Not applicable       | Owner-confirmed pass                                                                           |
| Reduced-motion static fallback             | Not applicable       | Owner-confirmed pass                                                                           |
| WebGL initialization/context-loss fallback | Not applicable       | Owner-confirmed pass                                                                           |
| Conditional chunk/network behavior         | Not applicable       | Brotli transfer confirmed on Deploy Preview; ~230 kB transferred for ~920 kB resource          |
| CPU/GPU profiling                          | Not applicable       | CPU 4×/6× idle traces owner-supplied; GPU source not isolated; one-off 80.5 ms GC not repeated |
| CDN compression                            | Not applicable       | Brotli confirmed; ~230 kB transferred                                                          |
| CPU-throttled initialization               | Not applicable       | CPU 4× trace supplied; page/layout/content cost flagged for Phase 6                            |
| Mobile/coarse-pointer fallback             | Not applicable       | Owner-confirmed; Canvas absent                                                                 |
| Physical lower-powered device              | Pending              | Not tested                                                                                     |
| Netlify Deploy Preview HTTP behavior       | Not applicable       | Owner-run verifier passed 303 checks, 0 warnings, 0 failures on 2026-12-12                     |

### Phase 6 owner-run verification — 2026-12-12

- Current source candidate: `PORTFOLIO_TERKINI_2026-12-12_PHASE6_DEPLOY_PREVIEW_VERIFIED.zip`.
- Owner-run `npm run check`: Node.js `24.22.1`, npm `11.19.1`; 27/27 tests passed; typecheck, ESLint, Prettier, client/server build, 13-route prerender, and static-output verification passed.
- Owner-run `npm run verify:deployment -- --url https://6b1cdee27ddda3b8930f128b--wahyukmr.netlify.app`: **303 passed, 0 warnings, 0 failures** on the pre-verification-tag source baseline.
- The owner supplied the exact Google Search Console HTML tag on 2026-12-12; the current patch adds it to the global root `<head>` and adds static/deployment assertions. A fresh build and Deploy Preview check are still required.
- This verifies the provided Deploy Preview at the time of the run. A production-origin smoke check, Search Console state, exact Upwork URL acceptance, real social-image rendering, and release/rollback approval remain open.
- The deployment verifier output was supplied by the owner; it was not independently re-run by the authoring environment.

Report test evidence as owner-confirmed, independently run, statically reviewed, or not verified. Do not claim a production preview or performance improvement without measurements.

## 6. Current phase — Blueprint Phase 6: Release Readiness

Phase 5 is closed. Keep the current 3D implementation unchanged unless new evidence shows a defect. Phase 6 is active with the following owner-confirmed decisions:

- Production canonical origin: `https://wahyukmr.netlify.app`. Netlify `URL` must match it; deploy-specific URLs must never become canonical.
- The portfolio used as an Upwork work sample publishes no email, phone number, physical address, social-media handle, or direct messaging identifier. Pre-contract discussions originating from Upwork stay in Upwork Messages.
- The default social preview image is deferred until genuine project screenshots are available. Do not use the current dashboard concept illustration as a product screenshot or social image.

A separate performance follow-up is recorded: `projects.ts` eagerly imports all localized Markdown and calls YAML/Zod/Marked parsing/rendering in a module-level initializer. The CPU 4× initialization trace shows Markdown tokenizer functions in the `projects` chunk. Evaluate moving content parsing/rendering to build-time generated data so the browser does not parse every case study during Home initialization. Keep this separate from the 3D milestone; use a scoped implementation plan and before/after bundle/runtime evidence.

Remaining release inputs are evidence, not guesses: check the production origin after production deployment; verify Search Console ownership and indexing; capture real social preview assets; check whether Upwork accepts the exact `.app` URL; review externally linked project sites for contact details; and define a rollback target.

## 7. Phase 6 source milestones — 2026-12-11

**Milestone 1 implemented:** canonical origin enforcement, removal of `googlebot=notranslate`, consistent page-level OG/Twitter text metadata, canonical `og:url`, Upwork-aware Contact copy without direct contact details, baseline security/cache headers, and static-output assertions. Owner deferred the default social preview image until real project screenshots are available. Both project repositories remain public/not archived; CookNify demo resolves to its expected page title.

**Milestone 2 implemented and owner-verified:** `scripts/verify-deployment.mjs` and `npm run verify:deployment -- --url <origin>` audit canonical/hreflang, localized metadata, Upwork-aware Home/Contact, robots/sitemap, HTTP 200/404, security headers, and cache policy. The earlier controlled fixture-server test passed 303 assertions. On 2026-12-12, the owner also ran the verifier against the actual Deploy Preview and received 303 passed, 0 warnings, 0 failures.

**Owner-run full quality gate passed on 2026-12-12:** `npm run check` (27 tests, typecheck, lint, format, build, 13 prerendered routes). **Still not verified:** production-origin smoke check, actual Netlify dashboard primary-site setting, functional deep QA of external demos, social preview rendering, Search Console ownership/indexing, exact Upwork acceptance of the `.app` URL, and final release/rollback. See `phase-6-release-readiness.md`, `phase-6-deployment-verification.md`, `phase-6-external-link-audit.md`, and `phase-6-search-console.md`.

## 8. Phase 6 deployment verification tooling — 2026-12-11

- Added `scripts/verify-deployment.mjs` and `npm run verify:deployment -- --url <origin>`.
- The verifier checks deployment HTTP status, canonical/hreflang and localized metadata, robots/sitemap alternates, Upwork-aware contact copy, 404 behavior, security headers, and cache policy. It expects canonicals to use `https://wahyukmr.netlify.app`, including on Deploy Previews.
- The controlled fixture-server run initially passed 303 checks. The subsequent owner-run live Deploy Preview result is recorded below.

## 9. Phase 6 owner-run Deploy Preview verification — 2026-12-12

- Preview: `https://6b1cdee27ddda3b8930f128b--wahyukmr.netlify.app`.
- Canonical origin: `https://wahyukmr.netlify.app`.
- Owner-run result: **303 passed, 0 warnings, 0 failures**.
- Covered 13-route HTTP/HTML behavior, canonical/hreflang, localized metadata, noindex root selector, robots/sitemap and alternates, unknown/fallback 404, Upwork-aware Home/Contact, security headers, cache policy, font revalidation, immutable HeroSceneCanvas caching, and Brotli delivery.
- This is Deploy Preview evidence. A production-origin smoke check after the production deployment, Search Console verification/indexing, exact Upwork URL acceptance, and final release/rollback remain open.

## 10. Phase 6 static-output verifier correction — 2026-12-12

The owner-run check completed toolchain, typecheck, 23 unit tests, lint, format, client/server compilation, and 13 prerenders, then failed only because the static verifier required a particular HTML attribute order for `hreflang` and `href`. The correction uses attribute-based matching for canonical, hreflang, and `og:url`; the SEO output is unchanged. Focused helper tests cover alternate attribute orders. Superseded by the successful 2026-12-12 owner-run `npm run check` (27 tests) and live Deploy Preview verifier (303 passes, 0 warnings, 0 failures).
