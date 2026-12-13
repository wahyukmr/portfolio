# wahyukmr — Personal Portfolio

A bilingual portfolio built to present selected frontend work, explain the decisions behind it, and make each case study readable without relying on a large visual effect or a client-side application shell alone.

The site publishes English and Indonesian pages, uses Markdown files for project case studies, and generates its public routes as static HTML at build time. A small procedural Three.js scene appears in the Home hero on eligible desktop devices; the primary content remains available when WebGL is unavailable or reduced motion is requested.

**Production origin configured in the source:** <https://wahyukmr.netlify.app>

## What is included

- Home, About, Projects, project detail, and Contact pages.
- English (`/en`) and Indonesian (`/id`) versions of each published page.
- Build-time prerendering for the root language selector, localized routes, and project detail pages.
- A static `404.html` and a deployment configuration that does not turn unknown URLs into HTTP 200 responses.
- Markdown case studies with validated YAML frontmatter.
- A root-level light/dark/system theme preference.
- A lazily loaded, decorative hero sculpture with an SVG fallback.

The two featured case studies are independent study projects, not client engagements. Their pages describe scope, contribution, and limitations separately; synthetic data and educational project features are not presented as validated commercial outcomes.

## Technology

| Area                         | Technology                                        |
| ---------------------------- | ------------------------------------------------- |
| UI                           | React 19, TypeScript 6                            |
| Routing and static rendering | React Router 8 Framework Mode                     |
| Build                        | Vite 8                                            |
| Styling                      | Tailwind CSS 4                                    |
| Localization                 | i18next, react-i18next                            |
| Project content              | YAML, Zod, Marked                                 |
| 3D hero                      | React Three Fiber, Three.js                       |
| Hosting                      | Netlify                                           |
| Tests and quality checks     | Node.js test runner, TypeScript, ESLint, Prettier |

The dependency ranges are declared in `package.json`; `package-lock.json` records the resolved dependency tree. GSAP and `@react-three/drei` are declared in `package.json` but are not imported by the current application source.

## Requirements

- Node.js `24.22.1` (also recorded in `.nvmrc` and `.node-version`).
- npm `11.19.1` (recorded in `package.json` as the package manager).
- Git.

Use the pinned toolchain before installing dependencies:

```bash
nvm install 24.22.1
nvm use 24.22.1
npm install --global npm@11.19.1
npm ci
```

`npm ci` installs from the committed lockfile. If you intentionally change dependencies, update and review `package.json` and `package-lock.json` together.

## Development

```bash
npm run dev
```

The development server runs through React Router's Vite integration.

## Verification

Run the complete local quality gate:

```bash
npm run check
```

The command verifies the toolchain, generates React Router types, runs the Node test suite, checks TypeScript, runs ESLint and Prettier, builds the static site, and validates the generated output.

Individual commands are available when diagnosing a failure:

```bash
npm run typecheck
npm test
npm run lint
npm run format:check
npm run build
```

After deploying a Netlify Deploy Preview, run the HTTP-level verifier against that preview URL:

```bash
npm run verify:deployment -- --url https://deploy-preview-123--your-site.netlify.app
```

The deployment verifier checks the deployed HTML, route responses, SEO metadata, sitemap/robots files, HTTP 404 behavior, and configured headers. It does not replace manual browser review or prove that a search engine has indexed the site. See [Deployment](./docs/deployment.md).

## Project content

Published project records live in `app/content/projects/`. Each project has one Markdown file per supported language (`en.md` and `id.md`). The build discovers project folders and generates localized detail routes from their slugs; no route component needs to be added for a normal project entry.

Read [Content authoring](./docs/content-authoring.md) before adding or changing a case study. The document describes the required frontmatter, image rules, translation pairing, and validation behavior.

## Documentation

- [Design and product direction](./docs/design-and-product.md) — audience, page purposes, information architecture, visual direction, and content principles.
- [Architecture](./docs/architecture.md) — routes, static generation, content pipeline, theme, 3D boundary, and deployment responsibilities.
- [Architecture decisions](./docs/architecture-decisions.md) — accepted decisions and the trade-offs behind them.
- [Content authoring](./docs/content-authoring.md) — the schema and workflow for project case studies.
- [Performance](./docs/performance.md) — current loading strategy, measurements, evidence limits, and follow-up areas.
- [Testing and quality](./docs/testing-and-quality.md) — automated checks and the scope of manual QA evidence.
- [Deployment](./docs/deployment.md) — Netlify configuration, canonical origin, static output, and deployment verification.

## Scope boundaries

This repository contains the portfolio website and its published case-study narratives. CookNify and the E-commerce Analytics Dashboard are separate projects; their application code and runtime architecture do not live in this repository. The portfolio does not include a CMS, authentication, a database, or a server-side API.
