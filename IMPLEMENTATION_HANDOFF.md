# Portfolio Development Handoff — Current Baseline

**Source baseline:** user-provided `portfolio-terkini.zip`.
**Branch metadata in the archive:** `chore/obsidian-precision` at `f060a08`; the archive also records `dev` at `ae167f9`.
**Baseline definition:** the complete uploaded working tree, including Part 1–3 changes that were not committed in the archive. Part 4 is authored on top of that exact source state.
**Git state:** no commit or push performed by this handoff. Apply the Part 4 patch only to a checkout containing the same uploaded baseline; do not apply earlier Part 1–3 patches again.

## Part 1 — Nexus Operator foundation

- Replaced the prior minimal teal hero visual with the Rose Signal / neon-industrial cyberpunk direction.
- Added a faceless procedural synthetic operator and Connected Core as separate React Three Fiber components.
- Added a static SVG fallback for mobile, reduced motion, constrained devices, Save-Data, WebGL failure, and context loss.
- Added lazy Canvas activation after intersection observation. The scene is eligible only on suitable large, fine-pointer viewports without reduced motion.
- Capped DPR, disabled antialiasing, shadows, and post-processing, and used low-power WebGL preferences.
- Reworked bilingual hero copy and primary actions.
- Retained floating desktop navigation and mobile bottom navigation.
- Applied Rose Signal accents to navigation, theme toggle, project cards, and route-level links.
- Corrected the malformed project-card Tailwind utility.

The character and Connected Core are procedural Three.js geometry. No third-party GLB is bundled. This avoids a Blender dependency and keeps external asset licensing and hosting decisions open until a model is selected and verified.

## Part 2 — Portfolio presentation and storytelling

- Rebuilt the Projects index with an editorial featured-project layout and supporting project presentation.
- Rebuilt project detail pages with a persistent project-context sidebar, readable long-form content, project media, and related-case navigation.
- Rewrote both project case studies in English and Indonesian while distinguishing project-wide scope from the owner's contribution.
- Added original explanatory cover diagrams and inline architecture/offline-flow diagrams. Editable SVG sources are retained; optimized WebP files are used in the UI.
- Marked all new media as `diagram`. They are explicitly identified as explanatory visuals, not product screenshots.
- Added a bilingual About layout grounded in the existing project evidence.
- Added a shared GitHub contact CTA. No email address, phone number, or unverified contact endpoint was invented.
- Added project-media loading and responsive-layout E2E assertions.
- Updated design, content-authoring, and testing documentation.

## Media and editorial integrity

- E-commerce Analytics Dashboard uses synthetic data. The case study does not claim real merchant integration, user validation, production scale, business outcomes, or benchmark results.
- CookNify is presented as an educational project. Project-wide features are separated from the owner's individual contribution.
- `coverKind: diagram` is used for the new covers. Use `screenshot` only for a real capture of a running product.
- New inline diagrams are hosted in `public/project-visuals/` and are loaded from the site's own origin.

## Earlier Part 1–2 verification record

- TypeScript/TSX syntax parsing: 27 files, zero parser diagnostics.
- PostCSS parse of `app/app.css`: passed.
- YAML/frontmatter structural validation: all four localized project Markdown files passed; cover paths exist.
- Local Markdown image references: all referenced public assets exist.
- SVG XML parsing: all source SVG files passed.
- WebP integrity and dimensions: all four new images passed; sizes are approximately 28–44 KB each.
- `git diff --check`: passed.

## Earlier Part 1–2 verification still pending

The project pins Node.js `24.22.1` and npm `11.19.1`. The handoff environment provides Node.js `22.16.0` and npm `10.9.2`, and no installed `node_modules`. Therefore the full `npm run check` gate was not executed: typecheck, ESLint, Prettier, unit/coverage tests, production build, and Playwright E2E remain to be run in the pinned environment. Static parsing is not a substitute for those checks.

## Part 3 — 3D scene refinement and runtime optimization

- Added three small procedural cyberpunk tech artifacts around the central operator: a data module, signal prism, and relay pod.
- Added industrial armor, collar, visor, and chest-rail detail to the faceless procedural character.
- Added a matching compact artifact treatment to the SVG fallback.
- Centralized ambient invalidation at 30 FPS on standard devices and 24 FPS on constrained devices. Scene components no longer invalidate the renderer from their own `useFrame` callbacks.
- Paused the render scheduler when the hero leaves the viewport or the browser document is hidden.
- Added constrained DPR settings and Save-Data, slow-network, memory, and CPU heuristics.
- Added an E2E assertion that Save-Data keeps WebGL disabled and leaves the SVG fallback visible.
- Recorded the asset decision: no external GLB is bundled until its downloadable file, license, attribution, texture payload, mesh complexity, and visual fit are inspected. This keeps the local Blender requirement at zero.

Part 3 verification is source-level only in the handoff environment. The pinned Node/npm toolchain, full application checks, built-browser tests, screenshots, and physical-device profiling remain outstanding. See `docs/implementation/nexus-operator-part-3.md`.

## Part 4 — release hardening

- Changed scroll reveal to progressive enhancement: static HTML remains visible when JavaScript is disabled or observer APIs are unavailable. Each reveal wrapper becomes animatable only after its observer is installed; observer construction failures also fall back to visible content.
- Added a shared SEO metadata helper for consistent Open Graph and Twitter metadata across all indexable pages. Social image paths are restricted to stable, root-relative same-origin URLs.
- Added a branded Rose Signal social preview image and project-specific share cards, all generated as local raster assets with verified 1200×630 dimensions.
- Added homepage Person/WebSite JSON-LD using the public GitHub profile already linked by the site.
- Added unit, browser, static-output, and deployment-verifier assertions for social previews, structured data, image delivery/caching, and no-JavaScript/reduced-motion reveal visibility.
- Added immutable caching for versioned `/social/*` assets and documented the filename-versioning rule.

Part 4 verification in this environment:

- TypeScript/TSX syntax parsing: 34 files, zero transpile diagnostics.
- Node syntax checks: `scripts/verify-static-output.mjs` and `scripts/verify-deployment.mjs` passed.
- SEO helper smoke checks: default/project mappings and rejection of external, protocol-relative, query-decorated, and fragment-decorated image URLs passed.
- Netlify TOML, CSS, SVG, and all social raster assets passed structural checks; each raster asset is 1200×630.
- `git diff --check` passed.

The pinned Node.js `24.22.1` / npm `11.19.1` toolchain and project dependencies are not installed here, and the npm registry is unreachable. Therefore `npm ci`, `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm run test:coverage`, `npm run build`, `npm run test:e2e:built`, and the live deployment verifier were not executed. Do not treat source parsing or asset integrity checks as substitutes for the full quality gate.

## Apply Part 4 on the uploaded baseline

The Part 4 patch is based on the exact working-tree contents of the user-provided `portfolio-terkini.zip`, including its local Part 1–3 modifications. Apply it to that same project state, not to the older `origin/dev` commit alone:

```bash
git status --short
git apply --check portfolio_part4_release_hardening.patch
git apply portfolio_part4_release_hardening.patch
```

Then use the repository-pinned toolchain and run the full gate:

```bash
nvm install 24.22.1
nvm use 24.22.1
npm install --global npm@11.19.1
npm ci
npm run check
```

After a Deploy Preview is available, verify the actual deployment:

```bash
npm run verify:deployment -- --url https://YOUR-DEPLOY-PREVIEW.netlify.app
```

Review the resulting diff before committing. No changes in this handoff have been committed or pushed to GitHub.

## Part 5 — responsive fidelity and interaction polish

- Raised key navigation, theme, language, case-study, and contact controls to a 44px minimum interaction target.
- Added mobile masthead and floating navigation safe-area handling, including horizontal cutout-aware padding and landscape-aware insets for the mobile tab bar.
- Improved narrow-screen hero and metadata wrapping and page-footer reflow.
- Added long-form case-study wrapping and contained scrolling styles for code blocks and Markdown tables.
- Increased the minimum size of small project provenance labels.
- Hardened optional WebGL eligibility against IntersectionObserver initialization errors and re-evaluated device/network conditions when online state or Network Information changes.
- Kept the static SVG experience available when offline or when observer initialization fails, including after WebGL has previously become active.
- Added Playwright regression coverage for interaction target sizes, 200% text scaling, mobile landscape, offline fallback, and observer-construction fallback.

Part 5 is source-level work on the Part 4 snapshot. Full `npm run check`, browser E2E, visual snapshots, and physical-device validation are still required under the repository-pinned Node.js/npm toolchain. No GLB assets or new runtime dependencies were added.

## Part 7 — HypJo model integration and Nexus Operator refinement (23 December 2026)

The active hero character is now HypJo's [Sci-Fi Cyborg Character](https://sketchfab.com/3d-models/sci-fi-cyborg-character-91f2c3da0a0648b7b371b4d9ff584e9f), distributed under CC BY 4.0 and hosted locally at `public/models/nexus-operator.glb`. The optimized binary is 527,316 bytes / 10,328 triangles with one mesh, one material, two embedded 1024 × 1024 WebP textures, no external resources, and no skinning/animation data. See `public/models/ATTRIBUTION.md`.

The scene is adaptive across capable desktop, tablet, and phone viewports; fine pointer only enables cursor response. Reduced motion, Save-Data, slow 2G, reported memory <=2 GB, <=2 CPU cores and WebGL/runtime failure retain the SVG fallback. The visual refinement restores a restrained Connected Core grid/ring/cage and replaces the square tech badges with small procedural React/TypeScript/Vite/Node-System artifacts. Lighting, DPR/frame caps, framing, extension validation and asset attribution have been revised.

The source-level refinement is prepared against the user-provided `portfolio(3).zip`; the full application check and visual acceptance have not been run here. The preparation environment has Node 22.16.0/npm 10.9.2, no project dependencies, and no working WebGL browser context. The user must apply the patch to the matching source snapshot and run `npm run check` with Node 24.22.1/npm 11.19.1, then inspect the model and profile on desktop/tablet/phone. **Part 7 is not signed off and Part 8 must not start until those checks pass.**

## Scene art-direction and lifecycle revision (24 December 2026)

The HypJo operator remains the active character. The GLB is framed from its measured bounds and camera frustum for a waist-up composition; the procedural fallback is adjusted to a similar frame. The SVG is the WebGL-level fallback, while the procedural Three.js operator is the in-Canvas loading/model-error fallback. They are alternative states, not three simultaneous characters.

Four procedural technology forms (React, TypeScript, Vite and Node/System) now share one restrained elliptical orbit behind the operator. The prior square CanvasTexture slabs are not restored. The Connected Core's primary ellipse shares the satellite orbit's phase (`-0.32 rad`), plane tilt (`[0.12, 0.045] rad`) and speed (`0.046 rad/s`); a quieter secondary ellipse, wireframe cage, nodes, connectors and CSS/SVG grid provide background depth. Rose Signal remains primary; cyan and violet are secondary.

The Canvas continues to live outside the route Outlet. The observer root margin can preload the scene, but the animation scheduler runs only while the Home visual anchor is actually visible. It pauses on inactive route, a hidden document or `pagehide` and resumes on `pageshow`. Constrained quality requests WebGL `low-power`. Scene motion uses local frame-time accumulators and Three.js object mutation rather than React state updates per frame. The new scene layout tests cover asymmetric source bounds, compact framing, responsive satellite radii and shared orbit constants.

This source revision is not a Part 7 acceptance sign-off. Full local `npm run check`, model/performance reports, physical-device visual review and WebGL context-loss checks remain required on Node.js 24.22.1/npm 11.19.1.
