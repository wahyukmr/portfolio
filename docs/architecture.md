# Architecture

## System boundary

This repository contains the portfolio website, its shared presentation components, and the localized Markdown records used to publish project case studies. The CookNify and E-commerce Analytics Dashboard applications are separate projects; this repository links to their public work but does not host their application code or runtime services.

The portfolio is a static, content-driven React application. It has no server-side API, database, authentication, user accounts, or CMS. Published content is known at build time and changes become public after a new build and deployment.

## Runtime and toolchain

| Concern         | Current implementation                      |
| --------------- | ------------------------------------------- |
| UI              | React 19 and TypeScript 6                   |
| Routing         | React Router 8 Framework Mode               |
| Build           | Vite 8 through the React Router integration |
| Styling         | Tailwind CSS 4                              |
| Localization    | i18next and react-i18next                   |
| Project content | YAML parser, Zod schema, Marked renderer    |
| Hero visual     | React Three Fiber and Three.js              |
| Hosting         | Netlify static output                       |

Node.js is pinned to `24.22.1` in `.nvmrc` and `.node-version`. npm is pinned to `11.19.1` through `package.json`. The exact dependency resolution is recorded in `package-lock.json`; version ranges in `package.json` should not be mistaken for the exact installed versions.

## Code responsibilities

| Location                                          | Responsibility                                                                                                            |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `app/root.tsx`                                    | HTML document shell, metadata slots, shared providers, global links, and route error boundary.                            |
| `app/routes.ts`                                   | Route tree for the language selector, locale layout, content pages, project details, and not-found routes.                |
| `app/routes/*.tsx`                                | Page-level metadata and composition for Home, About, Projects, project details, Contact, redirects, and not-found states. |
| `app/components/providers/ThemeProvider.tsx`      | Root-level theme preference store and synchronization with browser storage and system preference.                         |
| `app/components/ui/`                              | Shared navigation, theme control, and project-card presentation.                                                          |
| `app/components/three/`                           | Isolated hero visual, procedural scene, eligibility gate, and WebGL failure handling.                                     |
| `app/lib/i18n.ts` and `use-locale-translation.ts` | Translation resources and locale-aware React translation access.                                                          |
| `app/lib/site-config.ts`                          | Supported locales, initial language selection, and canonical site-origin validation.                                      |
| `app/lib/project-content.ts`                      | YAML frontmatter parsing, strict metadata validation, and constrained Markdown-to-HTML rendering.                         |
| `app/lib/projects.ts`                             | Discovery and eager loading of localized project Markdown and image assets, project lookup, sorting, and Home selection.  |
| `app/content/projects/`                           | Published EN/ID case-study content and project-local media.                                                               |
| `react-router.config.ts`                          | Static-rendering mode, route-template expansion, project-locale validation, sitemap, and robots generation.               |
| `netlify.toml`                                    | Static publish directory, build environment, redirect behavior, response headers, and caching rules.                      |
| `scripts/` and `tests/`                           | Toolchain, static-output, deployment, HTML parsing, and project-content verification.                                     |

The application keeps route composition and reusable presentation components separate without introducing a global state store for static project records. The data is repository-controlled and does not need a runtime API.

## Routes and localization

`app/routes.ts` defines the following route tree:

| Route                   | Module                            | Behavior                                                     |
| ----------------------- | --------------------------------- | ------------------------------------------------------------ |
| `/`                     | `redirect-home.tsx`               | Static language entry route; redirects in the browser.       |
| `/:lang`                | `lang-layout.tsx` plus `home.tsx` | Localized Home.                                              |
| `/:lang/about`          | `about.tsx`                       | Localized About.                                             |
| `/:lang/projects`       | `projects.tsx`                    | Localized project listing.                                   |
| `/:lang/projects/:slug` | `project-detail.tsx`              | Localized case-study detail.                                 |
| `/:lang/contact`        | `contact.tsx`                     | Localized Contact page.                                      |
| `/:lang/*` and `/*`     | `not-found.tsx`                   | Client-side not-found presentation for unmatched navigation. |

Only `en` and `id` are supported. The root route reads `preferred_lang` from localStorage first, then checks `navigator.language`, and finally falls back to English. An invalid stored value is ignored. The redirect uses client navigation with `replace`; `/` is marked `noindex, nofollow` and is not included in the sitemap.

The locale layout sets the document language and emits locale-aware metadata. The language switcher maps the current route to its equivalent path in the other locale rather than always returning to Home.

## Static generation

`react-router.config.ts` sets `ssr: false`. The application uses React Router Framework Mode to prerender the routes that are known at build time; there is no runtime SSR for the current portfolio.

The `prerender()` implementation:

1. Extracts concrete route templates from `app/routes.ts`.
2. Confirms that the required root, locale, About, Projects, project-detail, and Contact templates exist.
3. Reads the project directories under `app/content/projects/` and validates each slug against a lowercase kebab-case pattern.
4. Requires both `en.md` and `id.md` for every discovered project.
5. Expands `:lang` using the supported locales and `:slug` using the discovered project slugs.
6. Returns the resolved paths for static generation.

Unsupported route parameters or a missing locale file fail the build rather than silently publishing an incomplete language set. Content edits therefore require a new build and deployment.

The root language selector is prerendered separately. Published content routes are written beneath `build/client`. The build also writes `sitemap.xml` and `robots.txt` from the configured site origin and the same route set.

## Project content pipeline

`app/lib/projects.ts` discovers Markdown files and image assets with eager `import.meta.glob` imports. At module initialization it parses each Markdown file, validates its frontmatter, resolves its optional cover image, and renders the body to HTML. It then exposes locale-filtered lists and slug lookups to the route components.

`app/lib/project-content.ts` uses `yaml` to parse frontmatter and a strict Zod schema to validate the supported fields. `marked` renders the Markdown body with a custom renderer:

- raw HTML is escaped and displayed as text;
- links are retained only for the accepted URL protocols;
- images are retained only for HTTP and HTTPS URLs;
- generated image markup includes alt text and lazy/async decoding attributes.

The project module currently performs this parsing and rendering eagerly in the client-side bundle. This is a known performance consideration; it is not a build-time content compiler yet. See [Performance](./performance.md).

The exact metadata contract and authoring procedure are documented in [Content authoring](./content-authoring.md).

## Theme state

Theme preference is mounted at the root document layer so it survives route changes and route error rendering. The supported stored preferences are `light`, `dark`, and `system`.

An inline initialization script in `app/root.tsx` reads the stored theme before the page paints and toggles the `.dark` class on `<html>`. `ThemeProvider` then maintains the resolved theme, updates the root class, listens for cross-tab storage changes, and follows operating-system preference changes while the stored preference is `system`.

The theme control is not the source of truth for the DOM class. The store owns the preference; the root class is its rendered state.

## Hero visual boundary

`HeroVisual` renders an inline SVG first. It only requests the dynamically imported `HeroSceneCanvas` when all of the following are true:

- the viewport is at least `64rem` wide;
- the primary pointer is fine;
- reduced motion is not requested;
- the visual container intersects the viewport (with a `160px` root margin).

The Canvas scene is decorative and hidden from assistive technology. It uses a procedural sculpture rather than downloading an external model. The SVG remains visible until the Canvas reports readiness and is restored if the dynamic import or render fails, or the WebGL context is lost. The Canvas uses demand rendering and a DPR range of `[1, 1.25]`.

The scene is intentionally not a dependency of navigation or page content. Its behavior and available measurements are covered in [Performance](./performance.md) and the decisions behind it in [Architecture decisions](./architecture-decisions.md).

## Canonical URLs and search files

`app/lib/site-config.ts` defines the production origin as `https://wahyukmr.netlify.app`. On Netlify builds, the built-in `URL` value must normalize to that same origin or the build fails. Local builds use the production origin by default; `VITE_SITE_URL` is an explicit override for local-origin testing. The code does not use `DEPLOY_URL` or `DEPLOY_PRIME_URL` as canonical origins.

The locale layout emits canonical and alternate language links for indexable pages. The build writes a sitemap containing the localized content routes and their `en`, `id`, and `x-default` relationships. The root language selector and not-found pages are excluded from indexing.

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
- The current project-content module eagerly parses and renders all localized Markdown in the browser bundle.
- The decorative hero scene may not load on smaller/coarse-pointer devices or when reduced motion is enabled.
- Deployment response behavior must be checked on the actual Netlify URL; static-output verification alone cannot prove the hosted HTTP status codes or response headers.
