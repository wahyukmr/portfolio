# Architecture Decisions

This file records decisions that explain the current implementation. It keeps the original ADR identifiers where they remain useful; it is not a chronological work log. An accepted decision describes the chosen direction, while the source code and deployment configuration remain the authority for what is actually implemented.

## ADR-002 — Pin the Node.js runtime

**Status:** Accepted

**Decision:** Use Node.js `24.22.1` as the repository's exact local and deployment baseline. The `engines.node` range allows patch releases within Node 24 (`>=24.22.1 <25`), while `.nvmrc`, `.node-version`, GitHub Actions, and Netlify specify the tested baseline.

**Context:** The local development environment, CI, and Netlify build need a consistent runtime. Framework, bundler, and native tooling behavior can differ across major Node versions.

**Consequences:** Keep the version files, `package.json`, CI workflow, and `netlify.toml` aligned. Review supported Node 24 security releases and update the pin deliberately rather than allowing environments to drift independently.

## ADR-004 — Use npm and commit the lockfile

**Status:** Accepted

**Decision:** Use npm as the package manager and commit `package-lock.json`. The repository declares `npm@11.19.1` through `packageManager`; CI and Netlify use the same npm version.

**Reasoning:** `npm ci` installs the dependency tree recorded by the lockfile and is suitable for repeatable local, CI, and deployment installs.

**Consequences:** Review and commit `package.json` and `package-lock.json` together whenever dependencies change. Use `npm ci` for clean installs and avoid mixing package managers or committing a second lockfile.

## ADR-003 — Keep React Router 8 and Vite 8 as the application baseline

**Status:** Accepted (revised 3 December 2026)

**Decision:** Keep React Router 8 and Vite 8 as the framework and build-tool baseline. Do not downgrade to React Router 7 / Vite 7 without a technical requirement and a reviewed migration plan.

**Context:** React Router 8 and Vite 8 are the versions used by the current application and are reflected in the manifest and lockfile. Reverting to earlier major versions would require a migration without addressing a documented product requirement.

**Consequences:** `package.json`, the lockfile, framework configuration, CI, and documentation must stay aligned. Compatibility is assessed against the locked dependency tree and the actual typecheck, lint, build, and deployment results—not by major-version labels alone. A future major-version migration needs its own review and migration work.

## ADR-009 — Keep theme preference at the root document layer

**Status:** Accepted

**Decision:** Keep one theme store inside the root document provider boundary. Store `light`, `dark`, or `system` in localStorage and reflect the resolved theme through the `.dark` class on `<html>`.

**Context:** A theme preference should survive normal route navigation and route error rendering. In a statically generated page, the visitor's local preference is not known when HTML is generated, so the browser needs an early initialization step.

**Reasoning:** The root document remains mounted across route changes. A single store avoids treating an arbitrary DOM class as the only source of preference. The inline initialization script reduces the visible mismatch before React hydrates.

**Consequences:** The store synchronizes browser storage and operating-system changes when `system` is selected. The root class is an output of the store, not an independent setting. A static-host HTTP 404 is still a deployment concern; a React not-found component alone cannot make the server return status 404.

## ADR-010 — Use full static generation without runtime SSR

**Status:** Accepted (5 December 2026)

**Decision:** Use React Router Framework Mode with `ssr: false` and prerender the root entry route, all canonical EN/ID content routes, and every published project detail route at build time. Do not use runtime SSR for the current portfolio.

**Context:** The published pages and project set are known at build time. The application has no request-time authentication, personalization, database, or API requirement that needs a server to generate HTML per request.

**Alternatives considered:** Runtime SSR for every route, a hybrid SSR/prerender setup, or a catch-all SPA rewrite that returns HTTP 200 for unknown paths. None provides a current product requirement that justifies runtime server rendering; the catch-all 200 behavior would also hide genuine missing URLs from HTTP clients and crawlers.

**Consequences:** Content updates require a build and deployment. Every published project directory must have an `en.md` and `id.md` file. The build must generate all public routes and fail when a required route template, slug, or locale file is missing. Unknown direct URLs must return a real HTTP 404 from the static host.

**Implementation requirements:** Keep `/` as the language-selection entry route; generate localized pages and project details; publish `404.html`; do not add a blanket HTTP 200 rewrite; prevent the generated SPA fallback from becoming a public success route; and verify direct loads, refreshes, client navigation, and hosted 404 responses.

## ADR-011 — Use YAML, strict Zod metadata, and a constrained Markdown renderer

**Status:** Accepted (7 December 2026)

**Decision:** Parse project frontmatter with the `yaml` package, validate the result with a strict Zod schema, and render the Markdown body with Marked and a custom renderer. Do not interpret raw HTML in project Markdown as active HTML. Retain only accepted link and image URL schemes.

**Context:** The previous hand-written frontmatter parser supported a narrow subset of YAML and was sensitive to formatting changes. Marked produces HTML but is not itself an HTML sanitizer.

**Reasoning:** A standard YAML parser handles the metadata format consistently; the strict schema rejects unknown fields and invalid metadata; and the custom renderer narrows which markup can become active HTML.

**Consequences:** `yaml`, `zod`, and `marked` are direct runtime dependencies. Invalid frontmatter, duplicate YAML keys, unknown schema fields, unsupported status values, unsafe metadata URLs, or incomplete cover metadata fail content parsing. Raw HTML is escaped, link protocols are restricted, and image URLs must use HTTP or HTTPS.

**Trade-off:** The current `projects.ts` module eagerly imports, parses, validates, and renders all localized Markdown during module initialization. This keeps the content interface simple but adds content-processing code to the client-side path. Moving validated/rendered content generation to build time remains a performance investigation, not an implemented optimization.

## ADR-012 — Use one canonical site origin for SEO metadata

**Status:** Accepted (7 December 2026), refined by ADR-014

**Decision:** Canonical URLs, locale alternates, `og:url`, sitemap entries, and the sitemap reference in `robots.txt` must use one site origin. Deploy Preview hostnames must not become canonical URLs.

**Context:** Canonical URLs, locale alternates, Open Graph URLs, and sitemap entries must identify the same public site so that indexing signals remain consistent.

**Consequences:** Site-origin validation belongs in one shared configuration module. The final production-origin choice and Netlify build validation are recorded in ADR-014.

## ADR-013 — Use a lazy procedural hero sculpture with a static fallback

**Status:** Accepted (8 December 2026); performance review recorded 10 December 2026

**Decision:** Use one decorative procedural sculpture in the Home hero. Keep the React Three Fiber renderer in a separate dynamically imported module. Attempt to load it only on viewports at least `64rem` wide, with a fine pointer, when reduced motion is not requested, and after the visual approaches the viewport.

**Rendering policy:** Keep the inline SVG available until Canvas is ready. Use `frameloop="demand"`, DPR `[1, 1.25]`, `powerPreference: "low-power"`, and `preserveDrawingBuffer: false`. The scene does not use `useFrame`, a GSAP timeline, external models, or preloaded assets. Restore the static fallback after import/render failure or WebGL context loss.

**Context:** The visual direction calls for a distinctive but secondary 3D moment. A continuously animated or full-screen scene would compete with the page's primary purpose and create work that is not needed to explain the projects presented on the site.

**Consequences:** The Canvas is decorative and hidden from assistive technology; no essential information is carried only by the scene. The scene must remain optional and the SVG is the baseline experience. Do not add perpetual motion, extra models, or raise the chunk warning threshold solely to hide a build warning.

**Evidence and limits:** The recorded performance review measured a `HeroSceneCanvas` build chunk of 919.79 kB minified / 242.95 kB gzip and approximately 230 kB transferred with Brotli on a Netlify Deploy Preview. CPU-throttled idle traces did not show a recurring application scripting loop. These observations do not establish a physical low-end device performance budget or isolate GPU cost. See [Performance](./performance.md).

## ADR-014 — Fix the production origin and keep the portfolio contact surface limited

**Status:** Accepted (11 December 2026)

**Production origin decision:** `https://wahyukmr.netlify.app` is the configured production origin in `app/lib/site-config.ts`. On Netlify builds, the built-in `URL` must normalize to the same origin. Local builds use the configured production origin by default; `VITE_SITE_URL` is an explicit override for local testing. `DEPLOY_URL` and `DEPLOY_PRIME_URL` are not canonical origins.

**Contact decision:** Do not publish a personal email address, phone number, physical address, social-media handle, or direct messaging identifier on the portfolio. Home and Contact direct visitors who discovered the work through Upwork to continue pre-contract discussions in Upwork Messages. Project demo and source links remain work evidence rather than contact channels.

**Search and social metadata:** The bilingual site should not opt out of translated search-result titles/snippets. Indexable routes provide localized Open Graph and Twitter text metadata. A default social image is not fabricated; the dashboard cover is explicitly an illustration and is not used as a product screenshot or social preview image.

**Security and caching:** Netlify sets `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, a limited Permissions Policy, and a deliberately scoped CSP. Fingerprinted assets are immutable; stable-name fonts, `robots.txt`, and `sitemap.xml` are revalidated. This CSP is not a complete strict script/style policy.

**Open verification:** The source record identifies the production origin and contact decision. The exact hostname's acceptance in the intended Upwork portfolio editor, production-origin smoke testing, and any external linked-site contact review are separate owner checks; source-level metadata tests do not prove those external conditions.

## Review rule

Add or revise an ADR when a change materially affects routing/rendering, the content model, application state boundaries, security, deployment, or the hero-scene loading policy. Include the context, chosen option, rejected alternatives where useful, and consequences. Update the relevant implementation document at the same time so the decision record does not become a second, contradictory source of truth.
