# Wahyu Komarudin Hidayah — Portfolio

Personal portfolio for presenting selected projects, engineering decisions, and the process behind building digital products. The site supports English (`/en`) and Indonesian (`/id`) and follows an Editorial × Immersive direction.

## Current scope

- Home, About, Projects, project detail, and Contact pages.
- English and Indonesian content.
- Build-time static generation for all published routes.
- Static HTTP 404 page for unknown URLs.
- Theme preference stored locally in the browser.
- Markdown project content validated through YAML and Zod.

This is a content-driven portfolio, not a CMS or full-stack platform. Project case studies distinguish implemented work from prototypes, educational requirements, and unverified outcomes.

## Technology

React 19, React Router 8 Framework Mode, Vite 8, TypeScript 6, Tailwind CSS 4, i18next, Marked, YAML, and Zod. React Three Fiber and Three.js power an optional, lazily loaded hero sculpture; the rest of the portfolio remains usable without WebGL. GSAP is installed but is not currently used for an active animation.

## Requirements

- Node.js `24.22.1`
- npm `11.19.1`

Use the repository pin and install its exact npm version before installing dependencies:

```bash
nvm use 24.22.1
npm install --global npm@11.19.1
npm ci
```

## Development

```bash
npm run dev
```

## Quality checks

```bash
npm run typecheck
npm test
npm run lint
npm run format:check
npm run build
```

Run the complete sequence with:

```bash
npm run check
```

The build includes a static-output verification step for prerendered routes, `404.html`, Netlify redirect policy, and robots/sitemap consistency. To verify the deployed HTTP behavior, metadata, sitemap/robots, security headers, and cache rules on a Netlify Deploy Preview, run:

```bash
npm run verify:deployment -- --url https://your-deploy-preview.netlify.app
```

The verifier expects production canonicals to remain on `https://wahyukmr.netlify.app`, even when fetching a Deploy Preview. See [`docs/phase-6-deployment-verification.md`](./docs/phase-6-deployment-verification.md).

## Site URL

The confirmed production canonical origin is `https://wahyukmr.netlify.app`. Netlify's primary site URL (`URL`) is used during Netlify builds and must match that origin; Deploy Preview URLs are not used as canonical origins. Local builds default to the confirmed production origin. Set `VITE_SITE_URL` only when deliberately testing a different local origin. If the production domain changes, update `PRODUCTION_SITE_URL` in `app/lib/site-config.ts` and the static-output verifier together.

## Documentation

See [`docs/PORTFOLIO_IMPLEMENTATION_BLUEPRINT_UPDATED.md`](./docs/PORTFOLIO_IMPLEMENTATION_BLUEPRINT_UPDATED.md) for the product direction and implementation sequence. [`docs/PROJECT_CONTEXT.md`](./docs/PROJECT_CONTEXT.md) records current phase status and the next milestone. Repository operations and QA procedures are supporting documents listed in [`docs/README.md`](./docs/README.md).

Current engineering focus: Blueprint Phase 6 — Release Readiness. See [`docs/PROJECT_CONTEXT.md`](./docs/PROJECT_CONTEXT.md) and [`docs/phase-6-release-readiness.md`](./docs/phase-6-release-readiness.md).
