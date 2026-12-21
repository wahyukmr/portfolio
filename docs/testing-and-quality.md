# Testing and Quality

The repository uses unit and integration tests for content logic, Playwright tests for critical browser journeys, static-output verification, and targeted manual browser review. The automated suite protects representative behavior; it is not an exhaustive visual regression suite or formal WCAG conformance certification.

## Complete quality gate

Run the full local sequence with the pinned Node.js and npm versions:

```bash
npm run check
```

The `check` script runs:

1. `scripts/verify-toolchain.mjs` — verifies Node.js, npm, `.nvmrc`, `.node-version`, `engines.node`, and `packageManager` are consistent.
2. `npm run typecheck` — generates the project-content module, runs React Router type generation, and checks TypeScript (`tsc`).
3. `npm run test:coverage` — runs the Vitest unit/integration suite and writes V8 coverage reports.
4. `npm run lint` — runs ESLint.
5. `npm run format:check` — checks formatting with Prettier.
6. `npm run build` — verifies the toolchain, generates validated project data/HTML, builds the client/server artifacts through React Router, then runs static-output verification.
7. `playwright test` through `npm run test:e2e:built` — serves the built static output locally and runs Chromium browser tests for critical route, language, theme, navigation, and HTTP 404 behavior.

Individual commands are useful for isolating a failure:

```bash
npm run typecheck
npm test
npm run test:watch
npm run test:coverage
npm run test:e2e
npm run lint
npm run format:check
npm run build
```

## Automated test coverage

Vitest 5.1.2 is the unit and integration test runner. `npm test` runs the suite once, `npm run test:watch` keeps it in watch mode, and `npm run test:coverage` produces text, HTML, and LCOV reports under `coverage/unit/`. The coverage provider is V8. Coverage thresholds are intentionally not hard-coded yet; establish a measured baseline first, then introduce thresholds that protect critical modules without rewarding tests that only execute lines.

The current suite defines 178 Vitest cases on Linux: 68 individual cases, 104 parameterized cases, and 6 filesystem-symlink cases. The six symlink cases are skipped on Windows because creating symbolic links may require elevated privileges. The Playwright suite defines 39 browser tests and exercises all 12 localized public routes, plus the root redirect and static 404 paths. The two Nexus Operator additions verify that Save-Data keeps WebGL disabled and that a modest desktop capability profile selects the lower-DPR render configuration. This is a risk-based regression suite, not a claim that every possible input combination or every browser/device has been tested.

## React View Transitions

Localized client-side route changes use React 19.3's stable `<ViewTransition>` boundary around the persistent route outlet. The navigation and footer remain outside the boundary so they do not get captured or cross-faded with every page change. The boundary opts into `update` only; enter/exit and unrelated state updates are disabled by default. React Router coordinates link navigations through React Transitions, so the application does not call `document.startViewTransition()` or `startViewTransition()` manually.

The animation is a short opacity/vertical-offset transition (210 ms) and uses transform/opacity only. It does not add separate shared-element snapshots for the hero canvas, project images, or individual page sections. This keeps the ViewTransition boundary count to one and avoids animation libraries, per-frame JavaScript, timers, or persistent animation state. Browsers without the View Transition API continue to navigate normally. The route transition is disabled under `prefers-reduced-motion: reduce`. It only affects client-side route updates; prerendered HTML and the initial page load remain unchanged.

Playwright verifies that a supported Chromium browser runs the route-content transition, that navigation still works when the browser API is unavailable, and that the transition animation does not run when reduced motion is requested. These checks validate the configured behavior, not performance on every physical device; low-end device profiling remains a manual QA task.

The automated scenario matrix is organized by responsibility:

| Area                                | Scenarios protected                                                                                                                                                                                                                                                                                                                                                                      | Test layer                                                                      |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| Markdown frontmatter                | BOM/CRLF, missing delimiters, empty documents, malformed YAML, duplicate keys, required fields, strict unknown fields, types, defaults, trimming, status values, and optional metadata                                                                                                                                                                                                   | Vitest unit                                                                     |
| Markdown rendering                  | Raw HTML escaping, safe/unsafe link protocols, relative links, autolinks, safe/unsafe images, attribute escaping, GFM tables/lists                                                                                                                                                                                                                                                       | Vitest unit                                                                     |
| Site configuration                  | HTTPS/local origins, invalid origins, production-origin enforcement, locale preference and browser-language fallbacks                                                                                                                                                                                                                                                                    | Vitest unit                                                                     |
| Source content contract             | Every project has valid EN/ID metadata and the expected featured/supporting state                                                                                                                                                                                                                                                                                                        | Vitest integration                                                              |
| Content generation                  | Required directories/locales, content-root/project/Markdown symlinks, unsupported files/slugs, deterministic ordering, generated output stability, Vite asset imports, missing/invalid assets, URL/drive/relative traversal, cover symlinks, and atomic preservation on failures                                                                                                         | Vitest integration                                                              |
| Vite content watcher                | Event filtering, nested/hidden/outside paths, debounce/coalescing, unchanged-content no-op, Markdown and image add/change/unlink, referenced-cover deletion failure/recovery, project add/delete, partially-created projects, invalid-edit recovery, final-project deletion, idempotent disposal, server-close listener cleanup, and regeneration through a real Vite filesystem watcher | Vitest integration with fake timers, a fake watcher, and a real Vite dev server |
| Static HTML helpers                 | Attribute order/case/quoting, duplicate attributes, tag boundaries, missing tags                                                                                                                                                                                                                                                                                                         | Vitest unit                                                                     |
| Browser routing and content         | EN/ID routes, project detail, route-preserving locale switch in both directions, root language selection including unavailable storage, prerendered content with JavaScript disabled, unknown route and unknown project HTTP 404                                                                                                                                                         | Playwright E2E                                                                  |
| Browser preferences and interaction | Theme persistence, system preference changes, cross-tab storage events, unavailable storage, mobile bottom-tab navigation, language/theme utilities, desktop pill compaction on scroll, skip link, responsive widths, reduced motion, WebGL fallback, Save-Data fallback, constrained 3D profile                                                                                         | Playwright E2E                                                                  |
| Browser output and accessibility    | Page errors, titles/descriptions/canonical/hreflang/robots/Open Graph metadata on all localized page types, image loading, WCAG 2.1 A/AA axe scans across localized routes, 404, and the mobile bottom navigation                                                                                                                                                                        | Playwright E2E                                                                  |
| Static server behavior              | GET/HEAD, directory index resolution, rejection of unsupported methods, encoded slash/backslash traversal and malformed percent encoding, robots.txt, sitemap URLs, favicon asset responses, actual static response status and security headers                                                                                                                                          | Playwright API/E2E                                                              |

`tests/project-content.test.ts`, `tests/project-content-generator.test.ts`, and `tests/html-attributes.test.ts` import Vitest APIs directly. The old `node:test` runner and its former Playwright spec have been removed, so each browser scenario is maintained in one place. The Node built-in `assert` module remains appropriate inside one-shot build verification scripts such as `scripts/verify-static-output.mjs`; that script is a production-artifact gate, not a second test runner.

`npm run test:e2e` creates a production build and runs Playwright against the generated static output. `npm run test:e2e:built` runs the browser suite without rebuilding and is used by the full quality gate after `npm run build`. Playwright currently targets Chromium. The browser suite is intentionally focused on high-risk user journeys and public routes; it does not cover every possible browser/device combination.

Playwright's browser binary is installed locally with `npx playwright install chromium`. CI installs Chromium and its Linux system dependencies with `npx playwright install --with-deps chromium` before running `npm run check`.

The content watcher is tested at two levels. A fake Vite watcher/server makes debounce, event filtering, coalescing, error recovery, cleanup, and failure preservation deterministic. A separate integration test starts a real Vite dev server and changes a file on disk to verify that Vite's filesystem watcher actually triggers regeneration and a full reload. This catches integration problems that an event-emitter fake alone cannot detect. Filesystem symlink tests are skipped on Windows because creating symbolic links can require elevated privileges; the generator's symlink behavior is exercised in Linux CI.

The axe scans detect a useful class of automated accessibility issues, but a clean scan is not a formal WCAG conformance certification and cannot replace keyboard, screen-reader, contrast, and real-device review.

## Static-output verification

`scripts/verify-static-output.mjs` runs after the production build. It inspects the generated `build/client` directory and checks that:

- the root document and expected static routes exist;
- every discovered project has both EN and ID content files and corresponding detail pages;
- canonical pages have the expected robots directive and do not opt out of translated search results;
- the root redirect document is not indexed and includes the language choices;
- the root redirect bundle contains the stored-language and browser-language checks;
- client JavaScript bundles do not contain the project YAML parser, Zod validation path, or Marked renderer markers;
- the oversized embedded-raster SVG favicon remains absent and the configured PNG favicon exists;
- the static `404.html` is noindex and includes the expected preference bootstrap behavior;
- the Netlify configuration has no catch-all HTTP 200 rewrite and routes the generated SPA fallback to a 404;
- configured security and cache rules are present, including immutable caching for versioned social cards;
- each indexable route references its intended local social card, and the file signature, actual 1200×630 dimensions, MIME type, Open Graph fields, and Twitter image metadata agree;
- the homepage contains one valid Person/WebSite JSON-LD graph;
- sitemap entries, canonical links, and locale alternates use the expected origin and routes;
- the configured Google verification tag is present exactly once in the root document head.

This is a source/build artifact check. It does not make an HTTP request to Netlify and cannot prove the deployed server's response status or headers.

## Continuous integration

`.github/workflows/ci.yml` runs on pushes to `main` and `dev`, pull requests targeting those branches, and manual dispatch. The workflow checks out the repository, uses the Node version file, pins npm to `11.19.1`, runs `npm ci`, and executes `npm run check`.

The local Husky pre-commit hook and `lint-staged` apply ESLint/Prettier to staged files of the configured types. CI also installs Chromium before running the full gate so the Playwright suite can exercise the built static site. This is a fast local guard plus a broader CI check, not a guarantee that every visual or assistive-technology issue has been found.

## Recorded manual QA evidence

A manual browser review recorded on 8 December 2026 reported the following results:

| Check                                           | Recorded status | Evidence qualification                                    |
| ----------------------------------------------- | --------------- | --------------------------------------------------------- |
| Keyboard navigation and skip link in EN and ID  | Pass            | Reported manual check.                                    |
| Reduced-motion behavior                         | Pass            | Reported manual check.                                    |
| Home reading flow on desktop and mobile         | Pass            | Reported manual check.                                    |
| Both project detail pages on desktop and mobile | Pass            | Reported manual check.                                    |
| 200% zoom and narrow reflow                     | Pass            | Reported manual check.                                    |
| Light theme                                     | Pass            | Earlier reported check; not repeated in the final review. |
| Mobile navigation open state                    | Pass            | Earlier reported check; not repeated in the final review. |

The original record did not include browser/version information, viewport captures, or a test recording. These results are reported observations, not independently reproduced browser tests or formal WCAG conformance evidence.

## Deployment verification is separate

After a Deploy Preview is available, use the HTTP-level verifier described in [Deployment](./deployment.md). It checks hosted route responses, metadata, sitemap/robots, headers, and real HTTP 404 behavior. A passing local build cannot substitute for that remote check.

## Interpreting a pass

A passing `npm run check` means the configured automated source and build checks passed in the environment where the command ran. It does not, by itself, establish:

- production deployment success;
- search engine crawling or indexing;
- complete WCAG conformance;
- support for every browser/device;
- real-user validation of the study cases;
- a performance budget on physical low-powered devices.

Keep those claims tied to the evidence that actually exists.

## Recent presentation coverage

The Playwright suite also covers the editorial project index, provenance labels for project diagrams, project-context sidebars, related-case-study navigation, the global GitHub contact path, and a narrow-viewport case-study layout. These checks verify route wiring and core semantic structure; they do not replace screenshot comparison, keyboard review, real-device layout inspection, or an accessibility audit after visual changes.

## Part 4 — release hardening

The release-hardening suite covers the default Rose Signal social card, project-specific 1200×630 social cards, same-origin Open Graph/Twitter image metadata, homepage Person/WebSite JSON-LD, and progressive scroll-reveal behavior. Server-rendered content must remain visible when JavaScript is disabled; reveal opacity is activated per element only after its client-side observer is installed. Reduced motion, missing IntersectionObserver, and observer-construction failure must all preserve visible content. The static-output verifier checks the generated raster image signatures, actual dimensions, MIME type, route-to-card mapping, metadata consistency, cache rules, and structured-data graph. The deployment verifier additionally checks social image HTTP delivery and immutable caching plus JSON-LD on both localized homepages.
