# Architecture

## System boundary

This repository contains the portfolio website, its shared presentation components, and the localized Markdown records used to publish project case studies. The CookNify and E-commerce Analytics Dashboard applications are separate projects; this repository links to their public work but does not host their application code or runtime services.

The portfolio is a static, content-driven React application. It has no server-side API, database, authentication, user accounts, or CMS. Published content is known at build time and changes become public after a new build and deployment. Runtime diagnostics are local to the browser session: they are written to the browser console and a bounded in-memory buffer, with no remote telemetry endpoint or persistent visitor log.

## Runtime and toolchain

| Concern         | Current implementation                                        |
| --------------- | ------------------------------------------------------------- |
| UI              | React 19 and TypeScript 6                                     |
| Routing         | React Router 8 Framework Mode                                 |
| Build           | Vite 8 through the React Router integration                   |
| Styling         | Tailwind CSS 4                                                |
| Localization    | i18next and react-i18next                                     |
| Project content | YAML parser, Zod schema, Marked renderer (build-time tooling) |
| Hero visual     | React Three Fiber and Three.js                                |
| Hosting         | Netlify static output                                         |

Node.js is pinned to `24.22.1` in `.nvmrc` and `.node-version`. npm is pinned to `11.19.1` through `package.json`. The exact dependency resolution is recorded in `package-lock.json`; version ranges in `package.json` should not be mistaken for the exact installed versions.

## Code responsibilities

| Location                                          | Responsibility                                                                                                                                 |
| ------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `app/root.tsx`                                    | HTML document shell, metadata slots, shared providers, global links, runtime listener installation, and route error boundary.                  |
| `app/lib/diagnostics/runtime-diagnostics.ts`      | Structured client runtime diagnostics, sanitized context, a bounded in-memory buffer, and global error/rejection listeners.                    |
| `app/routes.ts`                                   | Compact route tree for the language selector, locale layout, content pages, project details, and not-found routes.                             |
| `app/routes/*.tsx`                                | Route adapters: page metadata, parameter handling, and composition through public feature entry points.                                        |
| `app/components/providers/ThemeProvider.tsx`      | Root-level theme preference UI integration over the disposable external theme store.                                                           |
| `app/components/providers/theme-store.ts`         | Browser theme state, storage/media synchronization, and explicit initialize/dispose lifecycle.                                                 |
| `app/components/ui/`                              | Site-level presentation such as responsive navigation and theme control.                                                                       |
| `app/components/shared/`                          | Site-wide shared presentation and structured data that do not depend on individual features.                                                   |
| `app/features/home/`                              | Home capability evidence mapping and the Home-owned Nexus Operator hero subsystem.                                                             |
| `app/features/home/hero-scene/hooks/`             | Separate browser eligibility/media subscriptions and anchor/observer/geometry lifecycle.                                                       |
| `app/features/home/hero-scene/scene-policy.ts`    | Pure hardware, viewport, motion, and network eligibility policy.                                                                               |
| `app/features/home/hero-scene/scene-layout.ts`    | Pure model framing, persistent canvas geometry, and presentation-state helpers.                                                                |
| `app/features/home/hero-scene/scene-state.ts`     | Pure reducer for requested, ready, disabled, and failed scene runtime transitions.                                                             |
| `app/features/projects/index.ts`                  | Public Projects API for cards and lightweight summary queries.                                                                                 |
| `app/features/projects/detail.ts`                 | Explicit detail-route API; the only feature entry point that exposes rendered long-form case-study content.                                    |
| `app/features/projects/components/`               | Projects-owned presentation components such as the project card.                                                                               |
| `app/features/projects/content/`                  | Projects-owned strict Zod schema and adapters between generic Markdown documents and project metadata.                                         |
| `app/features/projects/data/`                     | Separate summary and detail read models, locale filtering, sorting, slug lookup, and Home selection.                                           |
| `app/features/projects/seo/`                      | Projects-owned social preview metadata, shared by route metadata and release verifiers.                                                        |
| `app/lib/locale-config.ts`                        | The single supported-locale type/constants, initial language resolution, and locale-invariant path mapping.                                    |
| `app/lib/site-config.ts`                          | Production origin constant, origin normalization, and build-time production URL validation.                                                    |
| `app/lib/site-origin.ts`                          | Runtime import of the canonical build-time origin injected by Vite.                                                                            |
| `app/lib/i18n.ts` and `use-locale-translation.ts` | i18next initialization, resource registration, and locale-aware React translation access.                                                      |
| `app/lib/translations/{en,id}.json`               | Locale resources grouped by `common`, `home`, `projects`, and `about` namespaces.                                                              |
| `app/lib/content/markdown.ts`                     | Collection-neutral YAML frontmatter parsing and constrained Markdown-to-HTML rendering.                                                        |
| `scripts/content/collection-registry.mjs`         | Build-time registry of published localized collections, their source directories, index/detail route templates, locales, and route parameters. |
| `scripts/content/collection-discovery.mjs`        | Collection-neutral filesystem validation, localized-entry discovery, and route-path expansion.                                                 |
| `scripts/content/project-content-generator.mjs`   | Projects-owned compiler that validates metadata, renders HTML, resolves cover assets, and emits summary/body modules.                          |
| `scripts/commands/generate-project-content.mjs`   | CLI entry point for explicit generation and pre-dev/typecheck/build generation.                                                                |
| `scripts/content/project-content-vite-plugin.mjs` | Development-only watcher that regenerates project data after supported content or cover-asset changes.                                         |
| `scripts/commands/`                               | Node CLI tasks for build verification, static preview, deployment checks, and profiling.                                                       |
| `scripts/lib/`                                    | Shared Node helpers with unit tests in `tests/`.                                                                                               |
| `app/generated/projects.ts`                       | Generated localized ProjectSummary index and Vite cover-asset imports; ignored by Git and recreated by the generator.                          |
| `app/generated/project-bodies.ts`                 | Generated detail-only HTML body records; imported through the explicit Projects detail API and ignored by Git.                                 |
| `app/content/projects/`                           | Published EN/ID case-study content and project-local media.                                                                                    |
| `react-router.config.ts`                          | Static-rendering mode, route-template validation/expansion, collection discovery, sitemap, and robots generation.                              |
| `netlify.toml`                                    | Static publish directory, build environment, redirect behavior, response headers, and caching rules.                                           |
| `tests/`                                          | Vitest unit/integration tests, architecture boundary checks, and Playwright browser specs.                                                     |

The application uses feature ownership for project schema, summary/detail read models, and social metadata. Collection-neutral Markdown handling, locale primitives, site-origin configuration, and build-time collection discovery live in shared infrastructure. Feature entry points define what route modules may consume; `tests/architecture-boundaries.test.ts` guards the intended dependency direction. Static project records do not need a global state store or runtime API.

## Content collection boundaries

The current registry contains one published collection: `projects`. Its descriptor connects a source directory, localized index/detail route templates, supported locales, a slug rule, and route parameter mappings. The registry is build-time metadata only; it does not replace the Projects feature's Zod schema or compiler.

The shared collection-discovery helper validates directory/locale structure and expands route paths. Each feature remains responsible for domain frontmatter, content rendering policy where needed, generated record shape, and page composition. This avoids a single schema or compiler that attempts to understand projects, articles, products, and future unrelated content types.

A future Blog collection should add a Blog feature with its own schema, compiler, listing/detail routes, and generated data module, then register its route/source descriptor. It may reuse the shared Markdown parser/renderer and collection discovery where its editorial rules match. Digital products are a separate domain: a public catalogue may use static product descriptions, but checkout, orders, payment verification, and entitlements must not be represented as ordinary Markdown content.

## Routes and localization

`app/routes.ts` defines the following route tree:

| Route                   | Module                            | Behavior                                                     |
| ----------------------- | --------------------------------- | ------------------------------------------------------------ |
| `/`                     | `redirect-home.tsx`               | Static language entry route; redirects in the browser.       |
| `/:lang`                | `lang-layout.tsx` plus `home.tsx` | Localized Home.                                              |
| `/:lang/about`          | `about.tsx`                       | Localized About.                                             |
| `/:lang/projects`       | `projects.tsx`                    | Localized project listing.                                   |
| `/:lang/projects/:slug` | `project-detail.tsx`              | Localized case-study detail.                                 |
| `/:lang/*` and `/*`     | `not-found.tsx`                   | Client-side not-found presentation for unmatched navigation. |

Only `en` and `id` are supported. The root route reads `preferred_lang` from localStorage first, then checks `navigator.language`, and finally falls back to English. An invalid stored value is ignored. The redirect uses client navigation with `replace`; `/` is marked `noindex, nofollow` and is not included in the sitemap.

The locale layout sets the document language and emits locale-aware metadata. `app/lib/locale-config.ts` is the single authority for supported locale codes and maps the current route to its equivalent path in the other locale. The current route contract deliberately uses locale-invariant slugs: an English and Indonesian item share the same path suffix. Collection discovery rejects a missing locale partner, and the language switcher, canonical/hreflang metadata, and sitemap reuse the same path helper. Locale-specific slugs are not supported; adding them later requires a per-entry locale-alternate map rather than another string-replacement rule.

## Static generation

`react-router.config.ts` sets `ssr: false`. The application uses React Router Framework Mode to prerender the routes that are known at build time; there is no runtime SSR for the current portfolio.

The `prerender()` implementation:

1. Extracts concrete route templates from `app/routes.ts`.
2. Confirms the root, locale, About, and collection index/detail templates are present.
3. Reads each registered collection using `scripts/content/collection-registry.mjs` and the shared discovery helper.
4. Validates slugs and requires one Markdown file for every locale declared by the collection.
5. Expands each collection's registered route parameters into concrete paths.
6. Returns the complete route set for static generation.

Unsupported route parameters, an unregistered dynamic route, an invalid slug, or a missing locale file fail the build rather than silently publishing an incomplete language set. Adding a content item to an existing collection does not require a new route component. Adding a new collection requires its feature schema/compiler, route modules, route configuration, and registry descriptor. Content edits therefore require a new build and deployment.

The root language selector is prerendered separately. Published content routes are written beneath `build/client`. The build also writes `sitemap.xml` and `robots.txt` from the configured site origin and the same route set.

## Project content pipeline

Project content is compiled before the application is served or built. The `dev`, `typecheck`, and `build` scripts invoke `scripts/commands/generate-project-content.mjs`. That CLI delegates to the Projects-owned `scripts/content/project-content-generator.mjs` module. Collection-neutral discovery verifies the project folder and EN/ID Markdown file layout; the Projects feature parses its metadata using the strict Zod schema, resolves optional covers inside the same project directory, and renders the Markdown body to HTML.

The generator writes two ignored generated artifacts. `app/generated/projects.ts` contains only `ProjectSummary` metadata and Vite `?url` cover imports. `app/generated/project-bodies.ts` contains the rendered detail HTML keyed by locale and slug. `app/features/projects/data/projects.ts` imports only the summary module and exposes locale-filtered lists, sorting, selection, and slug lookups. `app/features/projects/data/project-details.ts` imports the detail-body module and combines its HTML with the matching summary. The published summary also omits the source-only relative `cover` path; only the resolved `coverUrl` is exposed to runtime consumers. The project detail route resolves the combined record through its React Router loader during prerendering. The `app/features/projects/index.ts` public API intentionally does not re-export detail data; the detail page imports `app/features/projects/detail.ts`, keeping long-form HTML out of Home and Projects listing dependency graphs. The browser receives prepared records rather than the YAML parser, Zod schema, or Markdown renderer.

`app/lib/content/markdown.ts` defines the collection-neutral Markdown boundary. It parses YAML frontmatter into an untyped document record and renders a constrained Markdown subset. `app/features/projects/content/project-content.ts` applies the Projects-specific strict Zod schema and exposes project-named parser/renderer adapters. The shared layer does not know about project status, tags, contribution, cover kinds, or demo/repository URLs.

During `npm run dev`, `scripts/content/project-content-vite-plugin.mjs` watches the Projects source directory for Markdown, project-folder, and supported cover-image events. It debounces bursts of file-system events, reruns the same generator, and asks Vite to reload the browser after valid changes. If generation fails, the error is reported in the terminal and the generator keeps the previous valid module; no partially generated module replaces it. Image changes also trigger a reload even when the generated TypeScript source is unchanged. This watcher is development-only; production builds remain deterministic and compile content once.

The shared renderer preserves the existing content safety boundary:

- raw HTML is escaped and displayed as text;
- links are retained only for the accepted URL protocols;
- images are retained only for HTTP and HTTPS URLs;
- generated image markup includes alt text and lazy/async decoding attributes.

A generation or validation error stops the CLI command before React Router starts or builds. Both generated outputs are prepared from the same validated source set; the detail body is written before the summary entry point. During development, an invalid edit is logged and the previous valid outputs remain available until the source is corrected. The initial dev startup, typecheck, and production build regenerate both artifacts automatically.

The exact metadata contract and authoring procedure are documented in [Content authoring](./content-authoring.md).

## Responsive navigation

`app/components/ui/Navbar.tsx` provides two responsive navigation presentations. At desktop widths, the primary links, language switcher, and theme control sit in a centered floating pill with a translucent backdrop. A passive scroll listener updates a compact state after the page passes a small threshold; CSS handles the size and motion change so the scroll handler does not perform layout measurements.

At mobile widths, the hamburger/dropdown navigation is replaced by a three-item bottom tab bar for Home, About, and Projects. Each tab has a Lucide icon and a visible text label. Language and theme controls remain in the top utility row instead of consuming one of the primary tabs. The bottom bar accounts for `safe-area-inset-bottom`, and the localized layout reserves bottom space so the bar does not cover the page footer or content. The decorative dot texture on the desktop pill reuses `public/assets/grid-dot.svg` through a CSS mask; it remains decorative and is hidden from assistive technology.

Navigation links use React Router `NavLink`, preserving active-route semantics for localized pages and project-detail descendants. Motion is transition-based, limited to the navigation surfaces, and disabled by the global reduced-motion rules.

## Theme state

Theme preference is mounted at the root document layer so it survives route changes and route error rendering. The supported stored preferences are `light`, `dark`, and `system`.

An inline initialization script in `app/root.tsx` reads the stored theme before the page paints and toggles the `.dark` class on `<html>`. `ThemeProvider` creates the external store and subscribes to it through `useSyncExternalStore`. The store updates the root class, listens for cross-tab storage changes, follows operating-system preference changes while `system` is selected, and has an explicit idempotent `initialize()` / `dispose()` lifecycle. The provider returns `dispose()` from its effect so observers and global listeners are removed on unmount or development remount.

The theme control is not the source of truth for the DOM class. The store owns the preference; the root class is its rendered state.

## Hero visual boundary

The Nexus Operator subsystem is owned by `app/features/home/hero-scene/`, not a global technology-specific components folder. Its feature public entry point exposes the visual to Home and the status provider/persistent host to the localized shell. `HeroVisual` renders the inline SVG first. `PersistentHeroSceneHost`, mounted in `LangLayout` outside the route `Outlet`, composes three focused seams: `useHeroSceneEligibility` owns media/capability subscriptions, `useHeroSceneAnchor` owns anchor discovery/observers/geometry/visibility, and `scene-state.ts` owns runtime transitions. Pure policy and geometry remain independently tested. The host remains the route-persistent composition boundary and lazily requests `HeroSceneCanvas` when the Home visual approaches the viewport. Capable desktop, tablet, and phone viewports can use 3D; a fine pointer only enables subtle cursor response. Viewports up to 1024 CSS pixels use constrained rendering quality, with a farther camera in portrait orientation.

Reduced motion, Save-Data, slow 2G, device memory at or below 2 GB, two or fewer logical CPU cores, WebGL unavailability, renderer failure, and context loss retain or restore the static SVG experience. The host keeps a healthy Canvas mounted across Home/Projects navigation, hides it away from Home, and pauses the shared demand-render scheduler. It does not gate same-origin local scene assets on `navigator.onLine`.

The current character is the locally hosted HypJo Sci-Fi Cyborg Character GLB. `OperatorModel` configures Meshopt decoding and preserves the source PBR material with only a restrained Rose Signal tint. The optimized binary contains no skinning or animation clips, so only low-amplitude transform motion is used. `ConnectedCore` provides the quiet grid/ring/cage structure; `TechArtifacts` provides four small procedural forms representing React, TypeScript, Vite, and Node/System.

The Canvas scene is decorative and hidden from assistive technology. The SVG remains visible until Canvas is ready and returns when the runtime fails. Page positioning, CTAs, navigation, selected projects, and all meaningful content remain ordinary DOM. See [Performance](./performance.md) for the recorded budgets and measurement constraints, and [Project roadmap and engineering checkpoints](./project-roadmap.md) for the remaining hero-lifecycle acceptance work.

## Canonical URLs and search files

`app/lib/site-config.ts` owns the production origin (`https://wahyukmr.netlify.app`), origin normalization, and Netlify build validation. `app/lib/site-origin.ts` exposes the origin injected by Vite to runtime metadata and falls back to the same production-origin constant. `app/lib/locale-config.ts` separately owns supported locale identifiers and path alternates; `i18n.ts` initializes translations and does not own deployment configuration. On Netlify builds, the built-in `URL` value must normalize to the production origin or the build fails. Local builds use the production origin by default; `VITE_SITE_URL` is an explicit override for local-origin testing. The code does not use `DEPLOY_URL` or `DEPLOY_PRIME_URL` as canonical origins.

The locale layout emits canonical and alternate language links for indexable pages. The build writes a sitemap containing the localized content routes and their `en`, `id`, and `x-default` relationships. The root language selector and not-found pages are excluded from indexing.

## Translation namespaces

Locale resources live in `app/lib/translations/en.json` and `id.json`, with matching `common`, `home`, `projects`, and `about` namespaces. `common` contains site chrome, accessibility, theme, footer, and shared error text. Each feature namespace owns its editorial page copy and metadata. `app/lib/i18next.d.ts` augments i18next types from the English resource so static namespace/key access is checked by TypeScript. When Blog or Digital Products is implemented, add a feature namespace and corresponding EN/ID resource branches rather than adding its strings to `common`.

## Dependency direction and feature APIs

The intended direction is route adapters → feature public APIs → shared application primitives. `app/lib/**` and site-level components do not import feature or route modules. A feature does not import a route, and a feature-to-feature dependency must use the target feature's explicit public entry point. The Projects feature exposes a summary API from `index.ts` and a deliberate detail API from `detail.ts`; this distinction prevents list routes from importing long-form article data. Node build scripts may use pure feature compiler/schema or metadata modules but must not import browser components or routes.

`tests/architecture-boundaries.test.ts` parses TypeScript, TSX, JavaScript, ESM, and CommonJS source under `app/` and `scripts/`, plus the root build-tool configurations. It checks static imports/re-exports, dynamic `import()`, literal `require()` calls, and TypeScript import types. The rules prevent runtime modules from importing build scripts/configuration, route modules from reaching generated data or feature internals, features from importing routes, another feature's internals, or site-chrome controls, and shared libraries/components from depending on higher application layers. Build configurations may depend only on `app/lib/locale-config.ts`, `app/lib/site-config.ts`, and the declarative `app/routes.ts` route tree. Build scripts may depend only on `app/lib/content/url-policy.ts`, `app/lib/locale-config.ts`, `app/lib/seo.ts`, `app/lib/site-config.ts`, the pure Projects content adapter, and the pure Projects social-card registry. Browser-oriented shared modules such as i18next initialization and translation hooks are not build dependencies. Negative fixtures exercise forbidden edges; positive fixtures exercise the supported Projects public entries. Treat this test as an architecture guardrail, not a replacement for reviewing runtime dependencies and bundle contents.

## Static-host behavior and headers

Netlify publishes `build/client`. There is no catch-all rewrite that maps every unknown URL to an HTTP 200 response. The generated `404.html` provides the static not-found page; `netlify.toml` also routes the generated `__spa-fallback.html` path to `404.html` with status 404.

The Netlify configuration sets:

- one-year immutable caching for fingerprinted `/assets/*` files;
- revalidation for stable-name `/fonts/*`, `/robots.txt`, and `/sitemap.xml`;
- `no-cache` and `X-Robots-Tag: noindex, nofollow` for `/404.html`;
- `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, and a limited `Permissions-Policy`;
- a deliberately scoped CSP containing `base-uri 'self'`, `object-src 'none'`, and `frame-ancestors 'none'`.

The CSP is intentionally not represented as a complete strict script/style policy. The current document includes inline bootstrap code, and a broader policy would need to be designed against the actual generated output.

## Important implementation constraints

- The app is static; changing project content requires a rebuild.
- A project must have both locale files to be included in the generated routes.
- Project Markdown parsing, Zod validation, and HTML rendering run in the pre-build generator rather than the browser runtime. A production build is still required to measure the resulting bundle size and compare it with the earlier eager-import baseline.
- The decorative hero scene may not load on smaller/coarse-pointer devices or when reduced motion is enabled.
- Deployment response behavior must be checked on the actual Netlify URL; static-output verification alone cannot prove the hosted HTTP status codes or response headers.
