# wahyukmr — Personal Portfolio

A bilingual portfolio built to present selected frontend work, explain the decisions behind it, and make each case study readable without relying on a large visual effect or a client-side application shell alone.

The site publishes English and Indonesian pages, uses Markdown files for project case studies, and generates its public routes as static HTML at build time. A small procedural Three.js scene appears in the Home hero on eligible desktop devices; the primary content remains available when WebGL is unavailable or reduced motion is requested.

**Production origin configured in the source:** <https://wahyukmr.netlify.app>

## What is included

- Home, About, Projects, and project detail pages.
- English (`/en`) and Indonesian (`/id`) versions of each published page.
- Build-time prerendering for the root language selector, localized routes, and project detail pages.
- A static `404.html` and a deployment configuration that does not turn unknown URLs into HTTP 200 responses.
- Markdown case studies with validated YAML frontmatter.
- A root-level light/dark/system theme preference.
- A lazily loaded, decorative hero sculpture with an SVG fallback.

The published case studies are independent study projects, not client engagements. Their pages distinguish implemented work from educational requirements and unvalidated product hypotheses; synthetic data is not presented as real merchant or user data.

## Technology

| Area                         | Technology                                       |
| ---------------------------- | ------------------------------------------------ |
| UI                           | React 19, TypeScript 6                           |
| Routing and static rendering | React Router 8 Framework Mode                    |
| Build                        | Vite 8                                           |
| Styling                      | Tailwind CSS 4                                   |
| Localization                 | i18next, react-i18next                           |
| Project content              | YAML, Zod, Marked (build-time tooling)           |
| 3D hero                      | React Three Fiber, Three.js                      |
| Hosting                      | Netlify                                          |
| Tests and quality checks     | Vitest, Playwright, TypeScript, ESLint, Prettier |

The dependency ranges are declared in `package.json`; `package-lock.json` records the resolved dependency tree. YAML, Zod, and Marked are development dependencies used by the pre-build content generator and tests. They are not part of the browser runtime. The current hero scene uses React Three Fiber and Three.js; GSAP and Drei are not installed because the application does not use them.

## Requirements

- Node.js `24.22.1` (also recorded in `.nvmrc` and `.node-version`).
- npm `11.19.1` (recorded in `package.json` as the package manager).
- Git.

Use the pinned toolchain before installing dependencies:

```bash
nvm install 24.22.1
nvm use 24.22.1
# Bash / Git Bash: leave the repository before upgrading global npm.
(cd "$HOME" && npm install --global npm@11.19.1)
npm ci
```

In Windows PowerShell, use this equivalent bootstrap before `npm ci`:

```powershell
nvm install 24.22.1
nvm use 24.22.1
Push-Location $HOME
try {
    npm install --global npm@11.19.1
} finally {
    Pop-Location
}
npm ci
```

`npm ci` installs from the committed lockfile. If you intentionally change dependencies, update and review `package.json` and `package-lock.json` together.

## Development

```bash
npm run dev
```

The development command generates the localized project-content module before starting React Router's Vite server. While the server is running, a Vite plugin watches project Markdown and supported cover assets. Valid changes are regenerated automatically and trigger a browser reload. If the content is temporarily invalid while you edit it, the error is reported in the terminal and the last valid generated module is kept; fix the source file to trigger another generation. You can also run `npm run content:generate` manually.

## Verification

Run the complete local quality gate:

```bash
npm run check
```

The command verifies the toolchain, generates React Router types, runs Node unit/integration tests, checks TypeScript, runs ESLint and Prettier, builds and validates the static site, then runs Playwright browser tests against the built static output.

Individual commands are available when diagnosing a failure:

```bash
npm run typecheck
npm test
npm run test:e2e
npm run lint
npm run format:check
npm run build
```

Install the Playwright Chromium browser once before running browser tests locally:

```bash
npx playwright install chromium
```

After deploying a Netlify Deploy Preview, run the HTTP-level verifier against that preview URL:

```bash
npm run verify:deployment -- --url https://deploy-preview-123--your-site.netlify.app
```

The deployment verifier checks the deployed HTML, route responses, SEO metadata, sitemap/robots files, HTTP 404 behavior, and configured headers. It does not replace manual browser review or prove that a search engine has indexed the site. See [Deployment](./docs/deployment.md).

## Project content

Published project records live in `app/content/projects/`. Each project has one Markdown file per supported language (`en.md` and `id.md`). The build discovers project folders and generates localized detail routes from their slugs; no route component needs to be added for a normal project entry.

Read [Content authoring](./docs/content-authoring.md) before adding or changing a case study. The document describes the required frontmatter, image rules, translation pairing, and build-time validation/rendering behavior.

## Documentation

See [Source archives and releases](./docs/source-archive.md) for the supported source ZIP and checksum workflow.

- [Design and product direction](./docs/design-and-product.md) — audience, page purposes, information architecture, visual direction, and content principles.
- [Architecture](./docs/architecture.md) — routes, static generation, content pipeline, theme, 3D boundary, and deployment responsibilities.
- [Architecture decisions](./docs/architecture-decisions.md) — accepted decisions and the trade-offs behind them.
- [Content authoring](./docs/content-authoring.md) — the schema and workflow for project case studies.
- [Performance](./docs/performance.md) — current loading strategy, measurements, evidence limits, and follow-up areas.
- [Testing and quality](./docs/testing-and-quality.md) — automated checks and the scope of manual QA evidence.
- [Deployment](./docs/deployment.md) — Netlify configuration, canonical origin, static output, and deployment verification.

## Scope boundaries

This repository contains the portfolio website and its published case-study narratives. CookNify and the E-commerce Analytics Dashboard are separate projects; their application code and runtime architecture do not live in this repository. The portfolio does not include a CMS, authentication, a database, or a server-side API.
