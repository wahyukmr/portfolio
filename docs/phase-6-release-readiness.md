# Blueprint Phase 6 — Release Readiness

**Status:** Active — source milestones 1–2 implemented; owner-run Deploy Preview verification passed \
**Updated:** 2026-12-12 \
**Predecessor:** Phase 5 accepted 2026-12-10. \
**Authority:** `PORTFOLIO_IMPLEMENTATION_BLUEPRINT_UPDATED.md`; this document is an execution checklist, not a replacement roadmap.

## 1. Goal and exit criteria

Prepare the existing static portfolio for a verifiable public release. Phase 6 covers canonical SEO, sitemap/robots, social previews, Upwork-compatible contact presentation, verified project links, security/cache headers, actual Netlify HTTP behavior, accessibility/browser smoke checks, performance observations, preview review, and publish/rollback readiness.

The portfolio is **not release-ready** until the production deployment, canonical metadata, deployed HTTP/header behavior, remaining social-preview requirements, public content/links, and release/rollback checks have evidence.

## 2. Owner-confirmed inputs and current implementation

| Area               | Decision / current implementation                                                                                                                                                                                                                                                            | Remaining verification                                                                                                                                                                                                                                                                                                                             |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Production origin  | Owner confirmed `https://wahyukmr.netlify.app`. `PRODUCTION_SITE_URL` in `app/lib/site-config.ts` is the canonical source. Netlify built-in `URL` must match it or the build fails. Local builds default to it; `VITE_SITE_URL` is an intentional local override.                            | Verify the Netlify site's primary URL is configured exactly as confirmed and inspect canonical output on the next Deploy Preview/production deploy. `URL` is the primary site origin; do not use `DEPLOY_URL` or `DEPLOY_PRIME_URL` for canonicals.                                                                                                |
| Canonical/hreflang | Locale layout emits canonical, `en`, `id`, `x-default`, and `og:url` from the same origin.                                                                                                                                                                                                   | **Owner-run Deploy Preview verification passed** for every published EN/ID route on 2026-12-12. Production-origin smoke check remains.                                                                                                                                                                                                             |
| Sitemap            | Build generates canonical EN/ID routes and project details; root and 404 are excluded; no synthetic `lastmod` or `priority`.                                                                                                                                                                 | **Passed on Deploy Preview:** `/sitemap.xml` returned 200, contained all 12 canonical EN/ID pages and alternates, and excluded root/404/fallback. Production-origin fetch remains.                                                                                                                                                                 |
| Robots             | Build writes `Allow: /` and a sitemap line using the canonical origin.                                                                                                                                                                                                                       | **Passed on Deploy Preview:** `/robots.txt` returned 200 and referenced the production sitemap origin. Production-origin fetch remains.                                                                                                                                                                                                            |
| Google translation | `googlebot=notranslate` has been removed. The site has separately authored `/en` and `/id` pages with hreflang, and should not opt out of Google's translated result titles/snippets.                                                                                                        | **Passed on Deploy Preview:** root and all indexable routes did not contain the notranslate opt-out. Search Console indexing state remains unknown.                                                                                                                                                                                                |
| Social metadata    | Every indexable route supplies localized OG/Twitter title and description; layout supplies `og:url`; project-detail uses a social image only for a non-illustrative cover.                                                                                                                   | **Text metadata passed on Deploy Preview** for all EN/ID routes. Default social image remains deferred until genuine project screenshots are ready; social-card rendering is not yet tested.                                                                                                                                                       |
| Contact / Upwork   | Home and Contact copy direct Upwork leads to Upwork Messages for all pre-contract discussions. Neither page publishes email, phone, physical address, social handle, or direct messaging ID.                                                                                                 | **Passed automated Deploy Preview check** on Home and Contact in both locales. Review linked repositories and portfolio assets before sharing. CookNify README links the author name to the owner's GitHub profile; treat it as a potential external-contact surface until reviewed.                                                               |
| Project links      | Both GitHub repositories are public and not archived. CookNify demo resolves to a page titled “CookNify \| Discover Restaurants”. EAD has no demo URL in current content.                                                                                                                    | Repository visibility and CookNify page response reviewed. Full interactive demo QA remains owner-side. See `phase-6-external-link-audit.md`.                                                                                                                                                                                                      |
| Static delivery    | `public/404.html`, explicit `__spa-fallback` 404, no catch-all 200.                                                                                                                                                                                                                          | **Passed on Deploy Preview:** valid pages returned 200; `/404.html` available/noindex; unknown route and `/__spa-fallback.html` returned real 404. Production-origin smoke check remains.                                                                                                                                                          |
| Security/cache     | Netlify sets nosniff, strict-origin referrer policy, frame denial, limited Permissions Policy, and scoped CSP directives for base URI, plugin objects, and frame ancestors. Sitemap/robots and stable-name public fonts revalidate; only fingerprinted Vite assets retain immutable caching. | **Passed on Deploy Preview** for all configured security/cache checks, including Brotli on the fingerprinted HeroSceneCanvas chunk. Production-origin headers remain to verify after production deploy. The CSP is intentionally not a full `script-src`/`style-src` policy because the static app contains inline bootstrapping/framework output. |
| Performance        | Hero chunk served with Brotli on Deploy Preview (~230 kB transferred for 920 kB resource); idle Main-thread traces at CPU 4×/6× were quiet.                                                                                                                                                  | Retain Phase 5 decision. Scene-ready time and physical low-powered Android remain unmeasured. Investigate eager client Markdown parsing separately.                                                                                                                                                                                                |

## 3. Phase 5 performance follow-up carried into Phase 6

The CPU 4× initialization trace showed `getRegex`, `blockTokens`, and `list` call sites in `projects-*.js`, alongside Layout 1,190.3 ms. Source inspection found that:

1. `app/lib/projects.ts` eagerly imports all localized Markdown files with `import.meta.glob(..., { eager: true })`.
2. Its module-level `allProjects` initializer parses every localized document and renders every Markdown body immediately.
3. `app/lib/project-content.ts` imports YAML, Zod, and Marked.
4. Home imports `getSelectedProjects()` from `projects.ts`, although project cards only need metadata and do not need the Markdown parser in the browser.

**Candidate direction:** validate and render Markdown during build, then expose a generated typed data module containing the metadata and rendered/safe HTML required by the client. Preserve content validation, URL safety, locale completeness, and deterministic builds. Measure client chunk size and CPU 4× initialization before/after. This is a separate scoped optimization; no change is included in this release-metadata milestone.

Priority: **P1 follow-up** if reproduced with a clean trace on the production route.

## 4. Upwork contact policy basis

Upwork's current help documentation makes three distinctions:

- A freelancer may share a website link with a potential client, provided the client is told to contact the freelancer only through Upwork until a contract starts.
- Portfolio items and linked sites must not contain contact details. Upwork's contact-safety guidance includes phone numbers, email addresses, physical addresses, communication-tool IDs, and social-media handles in its definition of contact information.
- There is a narrow exception for sharing an email address to gain access to a system (including a code repository) for project scoping. Even in that case, project communication must remain on Upwork until the contract starts.

Accordingly, the Home and Contact pages contain no direct contact method or personal handle. Both direct visitors who found the portfolio through Upwork to use Upwork Messages before a contract starts. Project repository/demo links are included as work evidence, not contact CTAs. The CookNify repository README links to the owner's GitHub profile in its author section; because Upwork's portfolio guidance also applies to linked sites, treat that profile link as a potential external-contact surface and review it before attaching the repository to an Upwork portfolio item. The repository itself is not modified by this portfolio change.

The Upwork portfolio guide recommends images at 1000 × 750 px (minimum 400 × 300 px) and warns that some hosting domains, including certain `.app` domains, may not be accepted as portfolio web links. The exact `wahyukmr.netlify.app` URL must therefore be tested in the Upwork form; acceptance cannot be inferred from the policy text.

References: [Upwork contact-information safety](https://support.upwork.com/hc/en-us/articles/360051749534-How-to-keep-your-contact-information-safe-on-Upwork), [Upwork freelancer portfolio guidance](https://support.upwork.com/hc/en-us/articles/360016144974-How-to-enhance-your-freelancer-profile), [Upwork pre-contract communication](https://support.upwork.com/hc/en-us/articles/360052511833-Get-to-know-each-other-before-a-contract), and [Upwork guidance for sharing files and project systems](https://support.upwork.com/hc/en-us/articles/360049608113-How-to-share-documents-files-and-more-on-Upwork).

## 5. Completed source milestone — 2026-12-11

- Canonical production origin confirmed as `https://wahyukmr.netlify.app`; resolver and Netlify primary URL guard implemented.
- Removed `googlebot=notranslate`, allowing translated search result titles/snippets. Google documents this rule as an opt-out from translation features.
- Added localized Open Graph/Twitter title/description to Home, About, Projects, Contact, and project detail. Locale layout emits canonical `og:url`.
- Deferred default social preview image per owner direction. Existing illustration cover is excluded from social-image tags.
- Removed GitHub profile from Contact as a direct contact route. Contact copy gives Upwork-specific pre-contract guidance and retains project navigation.
- Added Netlify security/cache headers and stronger static-output assertions.
- Verified the two GitHub repositories remain public and unarchived; CookNify demo responds with its expected page title.

Milestone 1 is source-level implementation. Milestone 2 adds an owner-runnable deployment verifier. On 2026-12-12 the owner ran it against `https://6b1cdee27ddda3b8930f128b--wahyukmr.netlify.app`; it returned **303 passed, 0 warnings, 0 failures**. This is live Deploy Preview evidence, not a production-origin smoke test. It does not prove Search Console indexing, social-card rendering, exact Upwork URL acceptance, or functional behavior of all linked external demos.

## 5A. Owner-run Deploy Preview verification — 2026-12-12

The owner reports the following successful commands on the Phase 6 verifier-fix source:

```text
npm run check
27 tests passed; typecheck, ESLint, Prettier, client/server build,
13 prerenders, and static-output verification passed.

npm run verify:deployment -- --url \
  https://6b1cdee27ddda3b8930f128b--wahyukmr.netlify.app
303 passed · 0 warnings · 0 failures
```

The verifier fetched the Deploy Preview and confirmed:

- `/` and all published EN/ID pages return HTTP 200 and HTML.
- Canonical URLs remain on `https://wahyukmr.netlify.app`, with expected `en`, `id`, and `x-default` alternates.
- Localized title/description, Open Graph, Twitter metadata, and `html lang` are present.
- No `googlebot=notranslate` directive remains.
- Home and Contact direct pre-contract discussion to Upwork Messages and do not expose personal contact routes.
- `robots.txt` references the production sitemap; `sitemap.xml` contains all 12 canonical content URLs and alternates, excluding root selector/404/fallback.
- `404.html` is available/noindex; unknown URLs and `/__spa-fallback.html` return HTTP 404.
- Configured security headers, cache revalidation/immutable rules, font availability, and Brotli compression for HeroSceneCanvas pass.

This result is based on the owner's pasted deployment-verifier output. It does not establish Google indexing or independently prove the current production deployment. The production-origin smoke check remains a distinct release step.

## 6. Remaining execution sequence

1. **Completed:** owner-run `npm run check` passed with Node.js `24.22.1`, npm `11.19.1`, and 27 tests.
2. **Completed:** owner-run Deploy Preview verifier passed 303 checks (0 warnings/failures). The verifier expects canonical `https://wahyukmr.netlify.app`, not the preview hash URL.
3. **Next:** inspect the deployed pages visually: `/`, `/en`, `/id`, About, Projects, Contact, and both project details. Confirm the layout, content, and project/demo navigation remain correct.
4. **Next:** complete a focused functional click-through of the CookNify demo and inspect both repository destinations. The E-commerce Analytics Dashboard remains source-only until a real public demo exists. See `phase-6-external-link-audit.md`.
5. **Next:** create a Google Search Console URL-prefix property for `https://wahyukmr.netlify.app/`; the owner-provided HTML meta tag is now implemented in the root document head. Deploy the patch, rerun `npm run verify:deployment`, click Verify in Search Console, submit `https://wahyukmr.netlify.app/sitemap.xml`, and monitor indexing. See `phase-6-search-console.md`.
6. Create genuine project screenshots for Upwork items (recommended 1000 × 750 px; minimum 400 × 300 px) and a separately composed social preview image for Open Graph/Twitter. Do not assume the same crop suits both placements; update OG/Twitter image metadata after approval.
7. Before adding `https://wahyukmr.netlify.app` to an Upwork portfolio item, test the exact URL in the Upwork portfolio editor. Upwork states some hosting domains, including certain `.app` domains, may not be supported; this is not a blanket ban. Review the CookNify README author-profile link and linked-site contact surfaces.
8. Complete the production-origin smoke check, remaining manual accessibility/browser checks, and release/rollback review. Carry the scene-ready/physical-device limitations and Markdown client-processing follow-up.
9. Publish only after the owner approves the remaining preview image/copy and release evidence. Record rollback to the previous successful Netlify production deploy.

## 7. Release evidence ledger

| Check                                             | Status                                                                                            |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| SSG route generation / static 404 output          | Owner-confirmed automated verifier pass in Phase 5                                                |
| Production domain choice                          | Owner confirmed `https://wahyukmr.netlify.app`; Netlify config/dashboard still to verify          |
| Canonical/hreflang/sitemap/robots source output   | Implemented; static verifier updated; re-run required                                             |
| `googlebot=notranslate`                           | Removed in source                                                                                 |
| OG/Twitter text metadata                          | Added to all indexable route modules                                                              |
| Default social preview image                      | Deferred until real screenshots supplied                                                          |
| Upwork-aware contact policy                       | Home and Contact copy updated; no direct contact details published by either page                 |
| Project repo visibility                           | Both public and not archived                                                                      |
| CookNify demo                                     | URL resolves to expected page title; interactive demo QA pending                                  |
| Netlify security/cache headers                    | Configured in source and passed on the owner-run Deploy Preview; production-origin headers remain |
| Actual Netlify HTTP status behavior               | Deploy Preview owner-verifier passed 303 checks; production-origin smoke check remains            |
| Markdown client-processing optimization           | Static source finding; separate investigation pending                                             |
| Final accessibility/browser/performance QA        | Pending Phase 6 release review                                                                    |
| Search Console property and indexing              | Not configured / not owner-verified                                                               |
| Exact Upwork acceptance of `wahyukmr.netlify.app` | Not tested in Upwork editor                                                                       |
| Production-origin smoke check                     | Pending after production deploy                                                                   |
| Production publish/rollback                       | Not started                                                                                       |

## 8. Deployment-verifier milestone — 2026-12-11

- Added `scripts/verify-deployment.mjs` and the `npm run verify:deployment -- --url <origin>` package script.
- The verifier uses the supplied Deploy Preview only as the fetch origin; the production canonical origin remains `https://wahyukmr.netlify.app`. It validates the published EN/ID routes discovered from project content.
- Checks include HTTP 200 for published routes, title/description/lang/OG/Twitter text metadata, canonical and hreflang links, robots directive, Upwork-aware Home/Contact content, robots/sitemap URLs and alternates, real HTTP 404s, `404.html` headers, security headers, font/cache headers, and fingerprinted HeroSceneCanvas cache/compression.
- Local `node --check`, CLI help, and a controlled local HTTP fixture test passed. Fixture result: **303 passed, 0 warnings, 0 failures**. This was the initial verifier test, not a substitute for live Deploy Preview evidence.

## 9. Static-output verifier follow-up — 2026-12-12

The initial `npm run check` completed typecheck, 23 tests, lint, format, builds, and 13 prerenders, then failed because the static verifier assumed `hreflang` preceded `href`. The fix parses tag attributes independently of serialization order; SEO output was not changed. Four focused tests cover alternate attribute orders. The owner subsequently reran `npm run check` successfully with **27 tests**, and the static output verifier passed.

This was a verifier robustness correction, not a relaxation of SEO requirements. Exactly one canonical and the expected `en`, `id`, and `x-default` alternates remain required.
