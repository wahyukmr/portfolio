# Testing and Quality

The repository uses Vitest for deterministic unit and integration tests, Playwright for browser-level behavior, and dedicated build/deployment verifiers for artifact and HTTP contracts. These layers serve different purposes: a unit test should not duplicate an end-to-end journey, and a build verifier should not become a second general-purpose test runner.

The automated suite is risk-based. It is not an exhaustive visual-regression suite, a cross-browser certification, or a formal WCAG conformance assessment.

## Quality gate

Use the pinned Node.js and npm versions, then run:

```bash
npm run check
```

The quality gate runs in this order:

1. `npm run verify:toolchain` checks the active Node/npm versions and confirms `.nvmrc`, `.node-version`, `engines`, `devEngines`, and `packageManager` agree.
2. `npm run typecheck` regenerates project content, runs `react-router typegen`, and then runs `tsc --noEmit`.
3. `npm run test:coverage` runs the Vitest unit/integration suite and emits V8 coverage reports.
4. `npm run lint` runs ESLint across application, configuration, script, and test source files.
5. `npm run format:check` checks the repository with Prettier.
6. `npm run build` generates project content, runs `react-router build`, and verifies the performance budget, hero-model asset contract, and prerendered static output.
7. `npm run test:e2e:built` runs Playwright against the freshly generated `build/client` output using the repository's static preview server.

The build and typecheck commands remain independently runnable: each one prepares the generated content it needs. The quality gate therefore performs content generation more than once. That is deliberate isolation, not an invitation to call the generator from application runtime code.

## Common commands

```bash
# Development
npm run dev

# Unit and integration tests
npm test
npm run test:watch
npm run test:coverage

# Browser tests
npm run test:e2e          # build first, then run Playwright
npm run test:e2e:built    # run against the existing build/client output
npm run test:e2e:ui
npm run test:e2e:headed
npm run test:e2e:debug

# Quality and build diagnostics
npm run typecheck
npm run lint
npm run format:check
npm run build
npm run verify:deployment -- --url https://deploy-preview-123--your-site.netlify.app
npm run report:performance
npm run report:hero-model
npm run profile:performance  # requires a successful production build
```

`test:e2e:built` deliberately does not rebuild. Use it only after a successful build; `npm run check` already follows that sequence. `npm run preview` serves the built static output with the same explicit 404 behavior used by Playwright. It is a local verification server, not a production hosting server.

## Vitest: unit and integration tests

Vitest 5.1.2 runs `tests/**/*.test.ts` in the Node environment. Tests import the Vitest APIs they use and isolate filesystem fixtures under temporary directories; no test globals are injected. The suite includes pure logic, content generation, content watcher integration with Vite, scene policy/layout, runtime diagnostics, SEO, HTML helpers, static request resolution, deployment URL/metadata parsing, and the repository toolchain contract.

`npm test` is a one-shot run, `npm run test:watch` starts the interactive watch loop, and `npm run test:coverage` adds V8 coverage. Reports are written to `coverage/unit/` in text, HTML, and LCOV formats. Coverage includes an explicit set of critical pure-logic and build-tooling modules; it is not whole-application coverage and does not claim that every React component, route, or CSS rule has a unit-level coverage percentage. CLI orchestration is verified through its dedicated static/build/HTTP checks rather than by treating every line in one-shot commands as a separately meaningful unit.

No arbitrary coverage threshold is configured yet. First keep a stable baseline in CI, review branch coverage for the explicitly included modules, and then introduce thresholds for important logic. A threshold should protect critical behavior, not encourage tests that execute lines without asserting meaningful outcomes.

Filesystem symlink cases are skipped on Windows where creating symbolic links may require elevated privileges. Linux CI exercises those cases. Read skipped counts in the Vitest output as an explicit platform limitation, not as passing execution.

## Playwright: browser tests

Playwright 1.66.0 runs against the built static site, not the Vite development server. The config starts `npm run preview` as its `webServer`, fixes the host/port to match `baseURL`, and does not reuse an arbitrary existing server. This keeps the browser suite representative of the prerendered artifact and its real 404 response.

The E2E specs are separated by behavior:

| Spec                                      | Responsibility                                                                                                           |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `tests/e2e/routes-and-content.spec.ts`    | Prerendered EN/ID routes, page content, metadata, JavaScript-disabled rendering, and route-preserving locale navigation. |
| `tests/e2e/hero-scene.spec.ts`            | Nexus Operator hero, fallback states, responsive scene policy, WebGL lifecycle, and persistent canvas behavior.          |
| `tests/e2e/runtime-diagnostics.spec.ts`   | Global browser error and unhandled-rejection capture, with checks that query strings and sensitive values are redacted.  |
| `tests/e2e/preferences.spec.ts`           | Language and theme preferences, storage behavior, and preference synchronization.                                        |
| `tests/e2e/view-transitions.spec.ts`      | Route View Transitions, unsupported API fallback, and reduced-motion behavior.                                           |
| `tests/e2e/navigation-responsive.spec.ts` | Desktop/mobile navigation, interaction targets, layout breakpoints, 200% text scaling, and landscape layout.             |
| `tests/e2e/static-routing.spec.ts`        | Static server HTTP behavior, response headers/assets, root handling, and real 404 responses.                             |
| `tests/e2e/accessibility.spec.ts`         | Axe WCAG 2.1 A/AA scans and forced-colors keyboard focus.                                                                |
| `tests/e2e/editorial-content.spec.ts`     | Project visual provenance, cover/diagram loading, case-study context, related projects, and contact links.               |

The suite currently targets Chromium only. Desktop and mobile viewports are browser emulations, not physical-device testing. CI runs with one worker and two retries for diagnostics, but `failOnFlakyTests` makes a test that only passes after retry fail the job; retries therefore do not silently turn flaky behavior into a green build. Local runs use two workers and no retries so intermittent failures are exposed immediately. CI generates an HTML report in `playwright-report/` and uploads it together with trace/screenshot diagnostics from `test-results/`. Traces are recorded on the first retry in CI; local failures retain a trace for inspection.

The persistent WebGL-canvas navigation and hero-transition tests probe WebGL 2 before the application mounts. This matches the Three.js `WebGLRenderer` contract; Three.js removed WebGL 1 support in r163. They skip only when the Playwright browser cannot create a WebGL 2 context. Once WebGL 2 is available, failure to reach the scene-ready state is a test failure, not a skip; this prevents renderer, asset, or lifecycle regressions from being mislabeled as an unsupported browser. The probe runs in a separate Playwright browser context and closes that context before the application test starts, so it does not consume the application context quota. Other tests exercise the static fallback policy and observer-unavailable cases independently. A skipped WebGL test is not evidence that canvas persistence passed; inspect Playwright output and retain a WebGL 2-capable CI/browser environment for that acceptance claim.

The Playwright browser binary is installed locally with:

```bash
npx playwright install chromium
```

CI installs Chromium and its Linux dependencies before running the quality gate:

```bash
npx playwright install --with-deps chromium
```

## Runtime diagnostics

The browser installs global `error` and `unhandledrejection` listeners from the root application. Resource-load failures and document-level Content Security Policy violations are classified separately from uncaught JavaScript errors. CSP records include the violated directive and enforcement disposition, never the blocked resource URI. The route error boundary reports non-404 route failures; the intentional not-found route is not treated as a runtime fault. The optional Nexus Operator model, WebGL context loss, scene error boundary, and first-frame timeout report their fallback/degradation events through the same diagnostic module.

Each record contains a timestamp, severity, source, sanitized error name/message, pathname-only route context, and a small allowlisted context object. Query strings and fragments are not recorded in route context. Absolute HTTP(S) URLs, email addresses, bearer values, and common token/secret/password assignments are redacted from messages and context. The in-memory buffer keeps at most 50 records and is not persisted. Records are emitted under the `[runtime-diagnostics]` console prefix for browser DevTools inspection.

No diagnostic event is sent to a third party or a project-controlled endpoint. This preserves the static hosting boundary and avoids introducing visitor telemetry without a separately reviewed privacy and retention policy. The trade-off is that diagnostics disappear when the page session ends and are not centrally aggregated.

**M4.5 acceptance — validated, 1 January 2027.** The repository owner confirmed successful completion of the full M4.5 acceptance procedure with the project's pinned Node.js/npm toolchain. This includes the `npm run check` quality gate and the browser runtime-diagnostics review described for this milestone. The submitted codebase archive contains the implementation and test sources, but not the execution logs or generated coverage/Playwright reports. The status is therefore recorded as owner-confirmed; this audit did not rerun the full suite or browser review.

**M4.6 acceptance — validated, 1 January 2027.** The repository owner confirmed successful completion of the full M4.6 acceptance procedure, including the pinned-toolchain quality gate, source archive generation from the local Git checkout, ZIP-content and SHA-256 verification, and dirty-working-tree rejection. The uploaded source archive does not include the original execution transcript or Git metadata; this status is owner-confirmed and was not independently rerun during this documentation update. See [Source Archives and Releases](./source-archive.md) and the [project roadmap](./project-roadmap.md).

## React View Transitions

The application uses React 19.3's stable `<ViewTransition>` component for narrowly scoped transitions: the persistent hero scene host, localized route content, and project-cover continuity between the index and detail page. These are separate boundaries with different responsibilities; the navigation, contact CTA, and footer remain outside the localized route-content boundary. React Router link navigations are coordinated through React Transitions. The app does not call `document.startViewTransition()` manually.

The route-content transition is limited to opacity and a small vertical offset. Project-cover transitions use named shared elements. The persistent hero has its own update boundary so the canvas can participate in route changes without wrapping the entire application shell. Browsers without the View Transition API retain normal navigation, and the transitions are disabled for reduced-motion preference. Playwright verifies the configured behavior, but it does not assert pixel-perfect snapshot continuity of every WebGL frame; desktop/mobile recordings and browser visual review remain necessary for that.

## Source archive policy

`npm run verify:source-archive` runs as part of `npm run check`. It inspects tracked paths and their Git
`export-ignore` attributes so local state and generated build/test artifacts cannot silently enter the
distributable source ZIP. `npm run archive:source` is a separate release operation: it requires a clean working
tree and packages the committed `HEAD` tree outside the repository, with a SHA-256 sidecar. See [Source archives
and releases](./source-archive.md).

## Build and artifact verification

The build commands are intentionally split between reusable code and one-shot verifiers:

- `scripts/commands/generate-project-content.mjs` invokes the content compiler before development, typecheck, and build.
- `scripts/commands/verify-performance-budget.mjs` checks generated client assets and the configured bundle/raster/font budgets. `report:performance` prints results; `verify:performance` applies strict failure behavior.
- `scripts/commands/verify-hero-model.mjs` checks the optimized GLB's size, topology, material count, embedded resource policy, supported extensions, attribution, and animation contract. `report:hero-model` reports; `verify:hero-model` is strict.
- `scripts/commands/verify-static-output.mjs` checks the actual `build/client` output, prerendered routes, metadata, sitemap/robots, static 404 configuration, social-card assets, and Netlify artifact rules.
- `scripts/commands/verify-deployment.mjs` makes HTTP requests to an already deployed preview/production origin. It is deliberately separate from the local build because a local artifact cannot prove how Netlify serves that artifact.

The static-output verifier uses Node's built-in assertion APIs because it is a finite release gate over generated artifacts, not a second test runner. Shared pure parsing and resolution helpers—including deployment URL and JSON-LD validation—live under `scripts/lib/` and have Vitest tests.

## Tooling layout

The `scripts/` directory is retained, but its responsibilities are narrow:

| Directory           | Responsibility                                             | What belongs there                                                                                                       |
| ------------------- | ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `scripts/commands/` | Executable repository commands called by npm scripts or CI | Thin CLI entry points, build checks, local static preview, deployment verifier, profiling orchestration.                 |
| `scripts/content/`  | Project-content domain tooling                             | Markdown/frontmatter compiler, Vite development watcher and their content-specific dependencies.                         |
| `scripts/lib/`      | Reusable, side-effect-controlled helpers                   | Static path resolution, HTML/deployment metadata parsing, toolchain inspection, performance and GLB budget calculations. |
| `tests/`            | Automated test source                                      | Vitest unit/integration tests and Playwright browser specs. Tests are not stored under `scripts/`.                       |

Do not move scripts into application `app/` code: they run in Node and often depend on filesystem, HTTP, image, or build APIs unavailable in the browser. Do not create a separate package/workspace just to wrap a few repository commands. If a helper becomes a reusable library consumed by another project, then extracting a package can be evaluated independently.

## Continuous integration

`.github/workflows/ci.yml` runs on pushes and pull requests to `main` and `dev`, plus manual dispatch. GitHub Actions reads the Node pin from `.nvmrc`, installs the npm version declared in `package.json`, calls `npm run verify:toolchain`, runs `npm ci`, installs/caches Chromium, and executes `npm run check`. The check command includes `npm run security:audit` (`npm audit --audit-level=high`) before type checking. External workflow actions are pinned to full commit SHAs with release comments, checkout credentials are not persisted, and the workflow token is restricted to read-only repository contents. Coverage and Playwright HTML reports are uploaded as workflow artifacts even when a later quality step fails.

`devEngines` in `package.json` uses npm's native project-toolchain check before install, CI install, and npm-run operations. `verify:toolchain` remains as an explicit cross-file assertion that the npm-native contract, `engines`, `.nvmrc`, and `.node-version` agree. There is no `preinstall` lifecycle hook: it is not needed for this and would duplicate toolchain enforcement during dependency installation.

Husky and `lint-staged` provide a local pre-commit convenience. They do not replace CI, and the full `npm run check` remains the required verification gate.

## Accessibility and manual verification

Axe scans are automated checks for a useful subset of accessibility failures; they are not a formal WCAG conformance certification. They do not replace keyboard-only testing, screen-reader review, color/contrast inspection, zoom and text-reflow review, or tests on physical phones and low-powered devices.

The suite includes a 200% root text-scaling check at narrow and medium widths across localized routes. It checks the document's actual horizontal scroll width and reports the first offending elements when overflow occurs. A passing run is an automated regression signal, not a replacement for examining the layout in a real browser.

Recorded manual QA evidence is retained in the relevant implementation notes with its date and limitations. Historical observations are not silently upgraded to current acceptance results when source changes occur.

## Deployment verification is separate

After a Deploy Preview is available, use the HTTP verifier described in [Deployment](./deployment.md). It checks hosted route responses, metadata, sitemap/robots, headers, and real HTTP 404 behavior. A passing local build cannot substitute for that remote check.

## Interpreting a pass

A passing `npm run check` means the configured automated source, build, and Chromium checks passed in the environment where that command ran. It does not establish production deployment success, search engine indexing, complete WCAG conformance, support for every browser/device, real-user validation of the case studies, or performance budgets on physical low-powered devices.

Raster assets are optimized during build through `vite-plugin-image-optimizer` and Sharp. SVG assets are intentionally excluded from that plugin and remain as reviewed source assets; do not add an SVGO dependency until its selector/DOM dependency graph can be updated without forcing incompatible major versions. The supply-chain policy test checks this boundary and the scoped overrides for vulnerable transitive dependencies.
