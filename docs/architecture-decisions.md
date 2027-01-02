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

**Consequences:** `yaml`, `zod`, and `marked` are direct development dependencies used by the content generator and tests, not browser runtime dependencies. Invalid frontmatter, duplicate YAML keys, unknown schema fields, unsupported status values, unsafe metadata URLs, or incomplete cover metadata fail content generation. Raw HTML is escaped, link protocols are restricted, and image URLs must use HTTP or HTTPS at the generic renderer boundary, but published project content must resolve to same-origin assets under the production `img-src` Content Security Policy; the static-output verifier rejects external image hosts.

**Trade-off:** The parser and renderer remain part of the repository's build/test toolchain, so clean builds require development dependencies. The generated HTML is trusted only because it is produced by the constrained renderer; raw HTML remains escaped and URL protocols remain restricted.

## ADR-012 — Use one canonical site origin for SEO metadata

**Status:** Accepted (7 December 2026), refined by ADR-014

**Decision:** Canonical URLs, locale alternates, `og:url`, sitemap entries, and the sitemap reference in `robots.txt` must use one site origin. Deploy Preview hostnames must not become canonical URLs.

**Context:** Canonical URLs, locale alternates, Open Graph URLs, and sitemap entries must identify the same public site so that indexing signals remain consistent.

**Consequences:** Site-origin validation belongs in one shared configuration module. The final production-origin choice and Netlify build validation are recorded in ADR-014.

## ADR-013 — Use a lazy procedural hero sculpture with a static fallback

**Status:** Superseded by ADR-017; historical context retained (8 December 2026)

**Decision:** Use one decorative procedural sculpture in the Home hero. Keep the React Three Fiber renderer in a separate dynamically imported module. Attempt to load it only on viewports at least `64rem` wide, with a fine pointer, when reduced motion is not requested, and after the visual approaches the viewport.

**Rendering policy:** Keep the inline SVG available until Canvas is ready. Use `frameloop="demand"`, DPR `[1, 1.25]`, `powerPreference: "low-power"`, and `preserveDrawingBuffer: false`. The scene does not use `useFrame`, a GSAP timeline, external models, or preloaded assets. Restore the static fallback after import/render failure or WebGL context loss.

**Context:** The visual direction calls for a distinctive but secondary 3D moment. A continuously animated or full-screen scene would compete with the page's primary purpose and create work that is not needed to explain the projects presented on the site.

**Consequences:** The Canvas is decorative and hidden from assistive technology; no essential information is carried only by the scene. The scene must remain optional and the SVG is the baseline experience. Do not add perpetual motion, extra models, or raise the chunk warning threshold solely to hide a build warning.

**Evidence and limits:** The recorded performance review measured a `HeroSceneCanvas` build chunk of 919.79 kB minified / 242.95 kB gzip and approximately 230 kB transferred with Brotli on a Netlify Deploy Preview. CPU-throttled idle traces did not show a recurring application scripting loop. These observations do not establish a physical low-end device performance budget or isolate GPU cost. See [Performance](./performance.md).

## ADR-014 — Fix the production origin

**Status:** Accepted (11 December 2026)

**Production origin decision:** `https://wahyukmr.netlify.app` is the configured production origin in `app/lib/site-config.ts`. On Netlify builds, the built-in `URL` must normalize to the same origin. Local builds use the configured production origin by default; `VITE_SITE_URL` is an explicit override for local testing. `DEPLOY_URL` and `DEPLOY_PRIME_URL` are not canonical origins.

**Search and social metadata:** The bilingual site should not opt out of translated search-result titles/snippets. Indexable routes provide localized Open Graph and Twitter text metadata. A default social image is not fabricated; the dashboard cover is explicitly an illustration and is not used as a product screenshot or social preview image.

**Security and caching:** Netlify sets `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, a limited Permissions Policy, and a deliberately scoped CSP. Fingerprinted assets are immutable; stable-name fonts, `robots.txt`, and `sitemap.xml` are revalidated. This CSP is not a complete strict script/style policy.

## ADR-015 — Compile localized project content before the app bundle

**Status:** Accepted (14 December 2026)

**Decision:** Validate project frontmatter and render localized Markdown before React Router/Vite builds the application. The generator writes a metadata-only ProjectSummary module with Vite-managed cover-image URLs and a separate detail-body module containing rendered article HTML. Browser modules consume those generated read models rather than importing the YAML parser, Zod schema, or Marked renderer.

**Context:** The previous `app/lib/projects.ts` used eager `import.meta.glob` imports and performed YAML parsing, schema validation, and Markdown rendering when the project module initialized. Project selectors are used by page routes, so this processing path could enter browser JavaScript despite all content being repository-controlled and known at build time.

**Alternatives considered:** Keep eager client-side parsing; dynamically import a parser when a project detail page opens; or compile the content before the application bundle is generated. Dynamic loading would defer the parser cost but would still ship content-processing code to visitors. The content is static and should be validated before publication, so pre-build generation has the clearest boundary.

**Consequences:** `scripts/commands/generate-project-content.mjs` runs before `dev`, `typecheck`, and `build` and delegates to the reusable `scripts/content/project-content-generator.mjs` module. It requires the development dependencies `yaml`, `zod`, and `marked`. The generated `app/generated/projects.ts` (ProjectSummary index) and `app/generated/project-bodies.ts` (detail HTML) are ignored by Git and recreated together by the generator. The listing read model does not import the detail-body module; `app/features/projects/detail.ts` is the explicit entry point for case-study detail and social-card data. Invalid locale pairs, metadata, or cover paths fail generation rather than being deferred to browser execution. The development watcher is documented separately in ADR-016.

**Verification:** The static-output verifier checks that known parser/validation markers are absent from generated client JavaScript. A fresh production build and before/after bundle measurement are still required before claiming a quantified size or runtime improvement.

## ADR-016 — Regenerate project content while the development server is running

**Status:** Accepted (15 December 2026)

**Context:** Project case-study content is edited more frequently, so requiring a development-server restart after each Markdown or cover change creates unnecessary interruption. The compiler already exists as a reusable function and can be called by both the CLI and Vite development integration.

**Decision:** Keep a single content compiler and expose it through a Vite development-only watcher. Watch project Markdown, project-directory changes, and supported cover assets. Debounce file-system events before regeneration. Reload the browser only after a valid generation or a cover-image change.

**Failure behavior:** A validation error is reported in the development terminal. The generator validates the complete source set before writing either artifact, stages each output through a temporary file, and publishes the detail body before the summary entry point. An incomplete edit does not replace the last valid outputs during normal generation. The developer corrects the source file and the next watcher event retries generation.

**Consequences:** Content edits are reflected locally without restarting Vite. The watcher is not part of production execution. New content still requires a successful static build and deployment before it appears on the public site. The watcher is not a CMS or a runtime content service.

## Review rule

Add or revise an ADR when a change materially affects routing/rendering, the content model, application state boundaries, security, deployment, or the hero-scene loading policy. Include the context, chosen option, rejected alternatives where useful, and consequences. Update the relevant implementation document at the same time so the decision record does not become a second, contradictory source of truth.

## ADR-017 — Keep the Nexus Operator procedural and centrally schedule ambient frames

**Status:** Accepted (21 December 2026)

**Decision:** Keep the faceless Nexus Operator, Connected Core, and the small industrial tech artifacts as procedural Three.js geometry for the current release. Do not add a third-party character GLB until the downloadable file, visual fit, texture payload, mesh complexity, rig, and license/attribution text have been inspected. Run the decorative scene with `frameloop="demand"` and one central 30 FPS scheduler (24 FPS on constrained devices). Pause scheduling when the hero leaves the viewport or the document is hidden. Individual scene components may mutate transforms in `useFrame`, but must not call `invalidate()` themselves.

**Context:** The art direction is now a character-centered neon-industrial cyberpunk scene. The project owner does not have a smooth local Blender workflow, so the implementation must remain buildable from code and browser-accessible tools. Listing-level information about external models is not sufficient to establish that a specific asset is safe and performant to ship.

**Consequences:** The initial character and surrounding objects remain code-built geometry. The SVG fallback mirrors the scene composition without requiring WebGL. Devices with very limited memory/CPU, Save-Data, or 2G connections use the static fallback; constrained capable devices use lower DPR and a 24 FPS schedule. Physical-device profiling and the pinned project checks remain release gates.

**Supersedes:** The former ADR-013 render policy, which described a single sculpture and did not specify centralized frame scheduling or surrounding tech artifacts. The lazy Canvas, static fallback, decorative semantics, and no-blocking-content principles remain in force.

## Amendment — adaptive Nexus Operator WebGL eligibility

**Context:** The original fine-pointer and large-viewport gate prevented capable touch-first tablets and phones from using the decorative scene. The current hero now has responsive camera framing and a constrained rendering profile for compact viewports.

**Decision:** Keep WebGL eligibility capability-based rather than input-device-based. A fine pointer enables only subtle pointer response. Use the static SVG for reduced motion, Save-Data, slow 2G, very low memory/CPU, and WebGL/runtime failure. Viewports up to 1024 CSS pixels use constrained quality; portrait orientation moves the camera back.

**Consequences:** The visual is more consistent across capable device classes, but compact 3D rendering must be verified on physical tablets and phones. Browser memory/core/network hints are heuristics and do not identify GPU capability reliably. The persistent Canvas and fallback remain required.

## ADR-018 — Use an optimized static GLB in the Nexus Operator hero

**Status:** Accepted, validation pending (23 December 2026)

**Decision:** Use HypJo's `Sci-Fi Cyborg Character` as the current local operator asset. Convert its material to glTF Metallic-Roughness, optimize with Meshopt, embed WebP textures capped at 1024 pixels, and distribute the resulting self-contained GLB under `public/models/nexus-operator.glb`. Treat the binary as a static mesh because the optimized asset contains no skinning or animation clips.

**Scene composition:** Keep the character as the focal point. Restore a restrained Connected Core behind it (grid, structural rings, sparse wireframe and connectors) and use four small procedural geometric tech artifacts. Rose Signal is the primary accent; Cyber Cyan and muted violet are secondary. Avoid the former large square CanvasTexture badges and a continuously rotating orbit.

**Runtime policy:** WebGL eligibility is capability-based across capable desktop, tablet and phone viewports. Fine pointer only enables subtle pointer response. Constrained quality applies through 1024 CSS pixels. Reduced motion, Save-Data, slow 2G, reported memory <=2 GB, <=2 CPU cores, WebGL failure and runtime failure retain the static SVG/fallback. The render loop remains demand-driven and centrally scheduled.

**Validation boundary:** The asset validator uses an explicit runtime extension allowlist that must stay synchronized with GLTFLoader configuration. It also requires embedded title, author, source and license metadata. A passing GLB audit or test suite does not establish visual model fit, material fidelity, context-loss recovery or physical-device performance. These remain Part 7 acceptance checks.

**Supersedes:** The no-external-model decision in ADR-017 and its earlier fine-pointer/large-viewport eligibility policy. The principles of a decorative optional scene, lazy loading, static fallback and centralized scheduling remain in force.

## ADR-019 — Separate content collection infrastructure from feature schemas

**Status:** Accepted (28 December 2026)

**Context:** Project content is currently the only published localized Markdown collection. Its schema, parser wrapper, query functions, generator, and prerender discovery had accumulated under generic `app/lib` paths or directly inside the React Router config. That structure made a second collection likely to duplicate filesystem validation and route expansion, or to force unrelated content types into one project-shaped schema.

**Decision:** Keep domain metadata and queries inside feature-owned modules. Move the Projects card, schema/Markdown adapter, and read-model queries to `app/features/projects/components/`, `app/features/projects/content/`, and `app/features/projects/data/`. Extract only collection-neutral Markdown document parsing and constrained rendering into `app/lib/content/markdown.ts`. Declare published localized collections in `scripts/content/collection-registry.mjs`; use `scripts/content/collection-discovery.mjs` for filesystem validation and route expansion. Keep the project compiler project-specific.

**Alternatives considered:** (1) retain the current project-only implementation and duplicate it when Blog is added; (2) build one generic schema/compiler capable of Projects and Blog; (3) introduce a headless CMS or runtime content API. The first creates drift, the second couples unrelated domain metadata and rendering assumptions, and the third is not required by the current static publishing model.

**Consequences:** Adding an item to Projects still requires only localized Markdown and optional project-local media. A new collection must provide its own schema/compiler and route modules, then register its source and route templates. Shared infrastructure validates collection layout and expands paths but does not decide feature semantics. The current registry contains Projects only; Blog and Digital Products are not implemented by this ADR. The SSG-first model and existing public URLs remain unchanged.

**Trade-offs:** The registry is build-time configuration and currently uses localized slug-based Markdown files. Collections with different storage or localization policies may need a separate discovery adapter rather than stretching this contract. The registry must stay aligned with `app/routes.ts` and supported locales; the build fails when the registered index/detail route templates are absent.

## ADR-020 — Enforce feature ownership and separate runtime read models

**Status:** Accepted (29 December 2026)

**Context:** The M3 architecture audit identified four concrete ownership problems: project listing data carried long-form rendered HTML, project social-card policy appeared in generic SEO/deployment paths, the Home hero lifecycle was organized as a single browser coordinator outside a named feature, and import direction was a convention without an automated guard. It also found that deployment origin, supported locales, and translation resources were coupled, while the root theme store had no symmetric disposal lifecycle.

**Decision:** Keep the existing React Router 8 SSG-first application and apply explicit feature boundaries without introducing additional architecture frameworks. The Projects feature owns its summary and detail read models, schema/compiler adapters, card components, and social preview manifest. The generator emits `app/generated/projects.ts` for summaries and `app/generated/project-bodies.ts` for rendered detail bodies. The Projects public API is split: `index.ts` exposes list/card operations; `detail.ts` exposes detail-body and detail-specific social metadata. The detail route resolves its record through the route loader, while Home and Projects listing only import summary data. Generated summaries omit the source-only relative `cover` path and retain the resolved asset URL. Route modules must use these entry points rather than import internal data files.

Move Nexus Operator under `app/features/home/hero-scene/`. Keep `PersistentHeroSceneHost` as the route-persistent composition component, while `useHeroSceneEligibility` owns media/capability subscriptions, `useHeroSceneAnchor` owns anchor/observer/geometry lifecycle, and a pure reducer owns runtime transitions. Keep renderer-specific first-frame detection and context-loss handling in `HeroSceneCanvas`. Preserve the current bootstrap contract: the Canvas uses `frameloop="always"` until the first presented frame, then returns to `frameloop="demand"`; the persistent host remains mounted across Home/Projects transitions and retains the static SVG fallback.

Separate `locale-config.ts`, `site-config.ts`, and `site-origin.ts`. Locale path construction is centralized and the current content contract explicitly requires locale-invariant slugs with complete EN/ID pairs. Translation resources are namespaced as `common`, `home`, `projects`, and `about`, with type augmentation driven by the English resource and parity tests for Indonesian. The theme external store has idempotent initialization and disposal, and the provider disposes browser observers/listeners on unmount.

Add `tests/architecture-boundaries.test.ts` to enforce shared-layer, route, feature, and build-script import direction. Add focused tests for the theme store lifecycle, Home capability evidence mapping, locale path policy, translation namespace parity, and scene state transitions.

**Alternatives considered:** (1) keep all feature modules in a shared global namespace and rely on code review; rejected because it does not enforce ownership. (2) add dependency-cruiser or an ESLint boundary plugin immediately; deferred because a small TypeScript-AST test covers the current graph without another dependency. (3) create one public Projects barrel for list and detail; rejected because re-exporting a top-level detail module from the listing entry could cause the detail module's generated HTML data to enter the list dependency graph. (4) rewrite the hero host wholesale; rejected because its WebGL first-frame and View Transition fixes are known-good contracts that should remain unchanged.

**Consequences:** Home and Projects listing routes depend only on ProjectSummary data. The detail route imports the body through its explicit public entry point. Generic SEO formats metadata but does not own project slugs or social assets. The route shell depends on Home's public feature API. Shared libraries and site-level components cannot depend on a feature or route; one feature cannot reach into another feature's internals. The current locale switcher and hreflang/sitemap output preserve path suffixes; locale-specific slugs require a future per-entry alternate-path map and are not silently approximated by string replacement. The static-output verifier resolves its expected canonical origin through the same `resolveSiteUrl` policy used by the React Router build configuration; it must not independently normalize `VITE_SITE_URL`. Raw Zod `ProjectFrontmatter` remains an implementation type and is not re-exported from the Projects public listing API.

**Navigation and page-composition scope:** The site Navbar remains a shared site-chrome component for this milestone. Do not extract a navigation framework for the current three links. When Blog or Digital Products introduce new route groups, move the navigation definitions into a small typed site-navigation module and add localized-path behavior tests; split desktop/mobile presentation only if they develop independent behavior. Home remains a route composition module; only its capability-to-project evidence mapping moved into the Home feature.

**Security and future commerce boundary:** This ADR does not add Blog or Digital Products, a CMS, API, payment provider, order store, or account system. Blog can later use a separate feature schema/compiler and the generic collection discovery where appropriate. A digital product catalogue may use SSG, but payment state, checkout sessions, webhook verification, idempotency, and entitlements require a trusted server-side boundary. No payment secrets or authoritative payment status may be placed in client code.

**Verification:** The source includes focused unit tests and boundary checks. M3 is considered validated only after the pinned Node.js/npm toolchain runs TypeScript, full Vitest/coverage, lint, formatting, production build/static verification, and the unchanged Playwright hero/navigation/View Transition suites. A before/after bundle measurement is required before claiming that splitting summary and detail modules reduced shipped JavaScript. The existing user-reported first-frame and responsive-overflow fixes must remain intact.

## ADR-021 — Generate hash-based Content Security Policy from prerendered HTML

**Status:** Accepted (31 December 2026)

**Context:** The static portfolio's existing Netlify CSP prevented framing, object embeds, and base-URL rewriting, but did not define a script execution policy. The SSG output contains framework-generated inline bootstrap scripts and a theme bootstrap, so `script-src 'self'` alone would block legitimate hydration. Broad `unsafe-inline` or `unsafe-eval` would weaken the intended script protection. The custom 404 document also contained an inline style block, while React reveal styles and the persistent WebGL anchor legitimately update style attributes at runtime.

**Decision:** After `react-router build`, run `scripts/commands/generate-security-headers.mjs`. It scans every public prerendered HTML file in `build/client`, excluding the internal `__spa-fallback.html` that is redirected to the actual 404 document. It computes SHA-256 sources for that document's exact inline executable script blocks (excluding external scripts and inert JSON data blocks), and computes style-element hashes separately. It writes a deterministic `build/client/_headers` file with one exact policy for each public HTML route and all of that document's route aliases. Every route policy contains only the script/style hashes for the HTML served at that route. The final `/*` catch-all uses the 404 document's CSP for unknown paths; the exact `/404.html` rule repeats the full security baseline and adds no-cache/noindex headers. Exact rules must precede the catch-all because Netlify applies the first matching `_headers` rule, and matching specific rules do not inherit the catch-all. Keep cache policy and route behavior in `netlify.toml`; do not duplicate CSP there. The custom 404 stylesheet is externalized to `public/404.css`. The policy uses a same-origin default, a hash-based `script-src`, `script-src-attr 'none'`, and narrow source directives. `script-src` includes `wasm-unsafe-eval` because the local Nexus Operator GLB requires `EXT_meshopt_compression` and Three.js `MeshoptDecoder` compiles its WebAssembly decoder at runtime; this permission does not authorize JavaScript string evaluation. The only inline exception is `style-src-attr 'unsafe-inline'`, isolated to style attributes needed by current runtime style updates.

**Alternatives considered:** (1) use only `script-src 'self'`; rejected because it blocks framework inline bootstraps. (2) add `unsafe-inline` to `script-src`; rejected because it largely removes inline-script protection. (3) move to nonce-based CSP using an Edge Function or a managed Netlify extension; deferred because the portfolio is static SSG and deterministic build-time hashes can authorize the exact script bytes without introducing a request-time edge runtime. (4) hand-maintain hashes in `netlify.toml`; rejected because hashes change with framework and route output. (5) keep the inline 404 style block under a broad style policy; rejected in favor of an external stylesheet.

**Consequences:** Netlify consumes `_headers` from the publish directory, and local `npm run preview` reads the same generated file and applies each route's own policy so Playwright tests exercise the production-equivalent behavior. The static-output verifier compares each generated hash set against the exact built HTML document and enforces a 4 KiB CSP budget per route. The deployment verifier validates each actual HTML response against that response's own CSP, rather than reusing one page's hashes for every route. The fallback policy uses only the 404 document's hash set, so the catch-all header does not grow with the number of published articles. A new external resource host requires a narrow directive change and a browser regression test. `style-src-attr 'unsafe-inline'` remains a deliberate exception and must not be broadened to the entire `style-src` directive.

**Limitations:** Build-time hashes authorize exact inline blocks but do not provide per-request nonces. They are suitable for this static build because the deployed HTML and header are generated together. HSTS was handled separately in M4.4 using a host-only one-year policy without `includeSubDomains` or `preload`; the deployment verifier checks the HTTPS response headers and the platform-level HTTP-to-HTTPS redirect. The repository owner confirmed the complete M4.4 validation on 1 January 2027. A passing local browser test alone still does not prove Netlify edge behavior; repeat the deployment verifier against a real Deploy Preview after relevant deployment or header-policy changes.

## ADR-022 — Keep runtime diagnostics local, structured, and bounded

**Status:** Accepted (1 January 2027)

**Context:** Runtime failures were previously handled by separate React boundaries and direct console calls. There was no consistent capture path for uncaught browser errors or unhandled promise rejections, and hero-scene fallback events were not recorded in a common format. The portfolio is a statically hosted client application without an application API or an established telemetry/privacy contract.

**Decision:** Route runtime events through `app/lib/diagnostics/runtime-diagnostics.ts`. Install global browser listeners for uncaught errors, resource-load failures, unhandled promise rejections, and document-level CSP violations from the root application. Report non-404 route-boundary failures and optional hero-scene/model degradations through the same module. Store only structured fields: timestamp, severity, a fixed source identifier, sanitized name/message, pathname-only route context, and a small allowlisted context map. Keep the most recent 50 events in memory and emit each record to the browser console with the `[runtime-diagnostics]` prefix.

**Privacy and scope:** Do not persist events to local or session storage and do not transmit them to a third-party or project endpoint. Omit stack traces, route query strings/fragments, resource URLs, and CSP blocked-resource URIs. Redact absolute HTTP(S) URLs and message fragments before retaining text. Sanitize URLs, email addresses, bearer values, and common token/secret/password assignments before recording messages and context. An intentional 404 response is not a runtime diagnostic.

**Alternatives considered:** (1) continue with direct `console.error`/`console.warn` calls; rejected because event shape and capture coverage remain inconsistent. (2) add hosted telemetry such as Sentry; deferred because this static portfolio has no approved telemetry destination, retention policy, or privacy disclosure. (3) persist diagnostics in browser storage; rejected because it creates a durable visitor-side log without a current support workflow or retention requirement.

**Consequences:** Developers can inspect structured runtime records in DevTools and tests can assert capture, redaction, and buffer behavior. Diagnostics do not survive a page session and cannot be aggregated across visitors; adding remote observability requires a separate decision covering consent, data minimization, retention, ownership, and deployment configuration. The capture listeners are cleaned up with the root component lifecycle.

**Verification:** Unit tests cover sanitization, bounded retention, detached snapshots, global listeners, resource failures, CSP violation capture, and cleanup. A Playwright test exercises actual browser event dispatch and verifies that query strings and test secrets do not appear in diagnostic output.

**Acceptance record (1 January 2027):** The repository owner confirmed that the complete M4.5 validation procedure was executed successfully, including the pinned-toolchain quality gate and the documented browser runtime-diagnostics review. M4.5 is accepted as validated. The submitted source archive does not include execution logs or generated coverage/Playwright reports, so this acceptance record is owner-confirmed rather than an independently reproduced test transcript.

## ADR-023 — Generate distributable source archives from clean Git trees

**Status:** Accepted; M4.6 validated (1 January 2027, owner-confirmed)

**Context:** The M4 security/resilience audit found that shared source ZIPs can carry local Netlify metadata, build output,
coverage, browser-test artifacts, and other ignored local state. `.gitignore` prevents many of these paths from
being added accidentally, but it does not remove an artifact that is already tracked, and manually compressing a
working directory can include `.git` metadata or untracked local files.

**Decision:** Generate the official source ZIP with `git archive --worktree-attributes` from `HEAD`. Require a clean working
tree, verify the repository's `export-ignore` policy first, and write the archive outside the repository.
Generate a SHA-256 sidecar for integrity verification. Keep `.gitignore` as the local-worktree boundary and
`.gitattributes` as the committed-archive boundary.

**Alternatives considered:** (1) manually ZIP the project directory; rejected because ignored and untracked local state can be included. (2)
use `.gitignore` alone; rejected because it does not affect already tracked paths or manual archive tools. (3)
add a ZIP library and implement a custom packager; rejected because Git already provides a portable,
dependency-free export mechanism for the committed tree.

**Consequences:** Source archives contain only committed source and documented project files, omit Git metadata and paths marked
`export-ignore`, and do not contain uncommitted changes. Developers must commit or stash changes before creating
an archive. Build products and test reports remain CI artifacts and are not copied into the source package. The
SHA-256 file detects archive corruption or mismatch with its supplied checksum but does not attest to code
review, provenance, deployment, or security.

**Implementation:** `scripts/lib/source-archive-policy.mjs` classifies excluded paths and checks the Git attributes of tracked files
and representative policy probes. `scripts/commands/verify-source-archive.mjs` is part of `npm run check`;
`scripts/commands/create-source-archive.mjs` creates the ZIP and checksum. The policy and command are covered by
`tests/source-archive-policy.test.ts`.

**Acceptance record (1 January 2027):** The repository owner confirmed that the full M4.6 procedure was completed from the actual local Git checkout, including the pinned-toolchain quality gate, source archive generation, archive-content and checksum verification, and dirty-working-tree rejection. M4.6 is accepted as validated. The submitted source archive does not include the original terminal transcript or `.git` metadata, so this record is owner-confirmed rather than an independently reproduced command transcript.

**Operational boundary:** Run `npm run archive:source` from the actual local Git checkout, never from an extracted source ZIP without `.git`. The archive identifier, current roadmap position, and remaining baseline-record requirements are maintained in [Project roadmap and engineering checkpoints](./project-roadmap.md).
