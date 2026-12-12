# Phase 6 — Deployment verification

**Status:** Owner-run Deploy Preview verification passed; production-origin smoke check remains
**Updated:** 2026-12-12
**Authority:** `PORTFOLIO_IMPLEMENTATION_BLUEPRINT_UPDATED.md` and accepted ADRs.

This document explains how to run the deployment verifier against a Netlify Deploy Preview or the production origin. It does not replace the blueprint's release acceptance criteria or manual browser review.

## 1. Prerequisites

- Apply the current Phase 6 source milestone.
- Use Node.js `24.22.1` and npm `11.19.1`.
- Run `npm ci` and `npm run check` successfully.
- Deploy the build to Netlify as a Deploy Preview. Do not use a production deploy only to test this milestone.

## 2. Run the verifier

Use the exact origin shown by the Netlify Deploy Preview, without a path:

```bash
npm run verify:deployment -- --url https://deploy-preview-123--your-site.netlify.app
```

For local Netlify CLI testing, loopback HTTP is allowed:

```bash
npm run verify:deployment -- --url http://localhost:8888
```

The verifier also checks that the exact owner-provided Google Search Console verification tag appears exactly once inside the fetched root (`/`) document `<head>`. The static-output verifier performs the same assertion against the prerendered root HTML.

The verifier deliberately distinguishes two origins:

- **Deployment origin:** the URL supplied with `--url`, used to fetch the current preview.
- **Canonical origin:** `https://wahyukmr.netlify.app`, expected in canonical links, hreflang, Open Graph URLs, sitemap, and robots.

A Deploy Preview must not advertise its unique hash URL as canonical.

## 3. What the script checks

The verifier derives published project slugs from `app/content/projects`, then checks:

1. HTTP 200 and HTML content type for `/`, all canonical EN/ID pages, and each project detail route.
2. One self-referencing production canonical per indexable page.
3. `en`, `id`, and `x-default` hreflang alternatives.
4. One `index, follow` robots directive on canonical pages, and no `googlebot=notranslate` opt-out.
5. The exact owner-provided Google Search Console verification tag appears exactly once inside the root document `<head>`.
6. Localized title, description, Open Graph URL/title/description/site name/locale, and Twitter card/title/description.
7. Upwork Messages guidance and absence of direct contact routes on Home and Contact.
8. `/robots.txt` and `/sitemap.xml` status, sitemap origin, route count, and expected URL membership.
9. Direct `/404.html` availability and noindex/cache headers.
10. A real HTTP 404 for `/__spa-fallback.html` and a unique unknown route.
11. Security headers, sitemap/robots revalidation, stable-name font revalidation, and immutable caching of the fingerprinted hero chunk when the local build assets are present.
12. Brotli/gzip/zstd on the hero chunk when the response exposes `Content-Encoding`. If a HEAD response omits the encoding, the script warns; confirm compression with a GET request in DevTools Network.

The script reports PASS/WARN/FAIL items and returns a non-zero exit code for failures.

### Static-output verifier: HTML attribute ordering

The static build verifier reads canonical, hreflang, and `og:url` values from parsed HTML tag attributes. It must not depend on the order in which React serializes attributes such as `href` and `hreflang`. Both of these are equivalent and must pass:

```html
<link rel="alternate" href="https://wahyukmr.netlify.app/en" hreflang="en" />
<link rel="alternate" hreflang="en" href="https://wahyukmr.netlify.app/en" />
```

This is a verifier robustness requirement, not a change to the SEO output or canonical strategy. Unit coverage lives in `tests/html-attributes.test.mjs`.

## 4. Checks the script cannot prove

The following remain manual:

- Netlify dashboard primary URL is exactly `https://wahyukmr.netlify.app`.
- Search Console ownership and indexing state.
- Upwork accepting the Netlify `.app` hostname in its portfolio link field.
- No direct contact information appears inside external linked sites or uploaded Upwork portfolio files.
- CookNify demo functionality and E-commerce Analytics Dashboard scope/limitations are accurate in the deployed experience.
- Browser visual, keyboard, screen-reader, reduced-motion, mobile, and physical lower-powered-device behavior.
- Social preview image and actual unfurl rendering; the default social image remains deferred until genuine project screenshots are ready.
- Final production approval and rollback target.

## 5. Interpretation

A passing script means the tested deployment origin satisfied the automated HTTP/HTML/header checks at that time. It does not mean Google has indexed the pages, Upwork accepted the URL, WCAG conformance is complete, or the site is approved for production.

For an Upwork portfolio item, official guidance says linked sites and portfolio files must not contain personal contact details. It also says a website link can be shared with a prospective client as long as pre-contract communication remains on Upwork. Some hosting domains, including certain `.app` domains, may not be supported; test the exact URL in Upwork before relying on it. See the current links in `phase-6-release-readiness.md`.

## 6. Owner-run Deploy Preview result — 2026-12-12

Deployment origin tested:

`https://6b1cdee27ddda3b8930f128b--wahyukmr.netlify.app`

Expected canonical origin:

`https://wahyukmr.netlify.app`

The owner supplied the complete verifier output. Result: **303 passed, 0 warnings, 0 failures**. The run checked all published EN/ID routes, canonical/hreflang and localized metadata, Upwork-aware Home/Contact copy, robots/sitemap membership and alternates, real 404 responses, configured security/cache headers, font revalidation, fingerprinted asset caching, and Brotli compression for HeroSceneCanvas.

The same owner also supplied a successful `npm run check` on Node.js `24.22.1` / npm `11.19.1`: 27 tests passed, typecheck/ESLint/Prettier passed, client and server builds passed, 13 routes were prerendered, and static-output verification passed.

This closes the owner-run Deploy Preview verification task. It does not prove that Google has indexed the site, that the production origin has already received the same build, that Upwork accepts this exact hostname, or that manual interactive/visual checks are complete. Run a production-origin smoke check after publishing the approved build.
