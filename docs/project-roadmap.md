# Portfolio Project Roadmap and Engineering Checkpoint Log

**Document role:** living project roadmap and acceptance ledger
**Last updated:** 2 January 2027 — ROADMAP-06
**Primary architecture reference:** `Portfolio Codebase Architecture & Engineering Audit` dated 27 December 2026
**Latest reviewed source package:** `portfolio(10).zip` (Git checkout snapshot); C-02 working output: `portfolio-chore-security-app-resilience-c-02-accessibility-lint.zip`
**Latest owner validation evidence:** `Pasted text (20270102-094313).txt` — full `npm run check` output; local Git command output confirming clean tree and audit preservation branch
**Source base:** `36900a27ffa1e9ffc94d7ca33a00b9b92287d3bb` on `chore/security-&-app-resilience`
**Current roadmap position:** Phase 0 completed; C-01 validated; C-02 accessibility lint rules restored in source, awaiting owner validation

This document is the operational plan for the remaining work on the portfolio. It translates the architecture audit into an ordered sequence, records what is already present in the latest source snapshot, defines completion criteria, and provides the checkpoint format used to keep the repository and documentation synchronized.

The architecture audit remains the authority for the engineering rationale and detailed findings. This document is the authority for the current execution order and checkpoint status. When the source changes, update this document rather than starting a parallel roadmap or reviving the old M4 sequence as the main project plan.

---

## 1. Project outcome and scope

The primary outcome is a maintainable, accessible, secure, content-led personal portfolio with localized EN/ID pages, reliable static generation, predictable deployment, and an optional decorative 3D hero that never blocks the website's content or navigation.

The current architecture should remain:

- React Router Framework Mode with `ssr: false` and explicit build-time prerendering for public editorial routes;
- static localized pages, canonical/hreflang metadata, generated sitemap and robots output, and a real static 404 response;
- validated Markdown content compiled at build time;
- feature-owned domain data and a small shared UI/runtime layer;
- a minimal theme store;
- a lazy Three.js hero with a static fallback;
- Netlify static hosting for the portfolio until a concrete server-side product requirement exists.

The project does **not** need a rewrite, microservices, a generic plugin framework, a global state library, a repository class for static Markdown, or full Clean Architecture. The future target structure in the audit is a direction for boundaries, not a command to move every file pre-emptively.

### Definition of completion for the core portfolio

The core portfolio can be considered engineering-complete when:

1. Phase 0 is closed with an identifiable, reproducible repository baseline.
2. Phases 1 and 2 meet their acceptance criteria so build tooling and content/route generation have clear ownership.
3. Phase 3 meets its lifecycle, fallback, cleanup, and performance acceptance criteria.
4. Phase 4's current UI/i18n boundaries are sufficient for the agreed portfolio scope, with known accessibility and route semantics corrected.
5. The full pinned-toolchain quality gate passes and production deployment receives a separate smoke/security check.
6. The documentation and checkpoint ledger agree with the accepted source snapshot.

Phases 5–7 are conditional product expansions. They are not required to declare the current personal portfolio complete. They begin only after an explicit product decision: publish a blog, sell digital products, or accept payments.

---

## 2. Source-of-truth rules

Use the following order when sources disagree:

1. **Latest user-confirmed repository snapshot** — source code and tracked documentation currently under review.
2. **This roadmap** — current phase position, execution order, accepted checkpoint history, and next milestone.
3. **Portfolio Codebase Architecture & Engineering Audit** — architecture rationale, original findings F-01 through F-13, recommendations, and target acceptance criteria.
4. **Feature-specific documentation and ADRs** — detailed implementation contracts for the affected area.
5. **Older audit snapshots, patches, handoff documents, and chat summaries** — historical evidence only; never silently treat them as the current source.

The audit dated 27 December 2026 describes an earlier repository snapshot (`portfolio(6).zip`, branch `chore/obsidian-precision`, HEAD `0291ea9`) and reported 57 changed/untracked paths in that earlier working tree. Those exact Git facts are historical and must not be copied forward as facts about the current snapshot.

The 2 January 2027 upload `portfolio(10).zip` includes the `.git` directory and the working-checkout snapshot. Its inspected `HEAD` is `36900a27ffa1e9ffc94d7ca33a00b9b92287d3bb` on `chore/security-&-app-resilience`. The owner subsequently supplied local Git output showing `git status --short` empty and `git branch --contains 0291ea9` listing `archive/portfolio-audit-2026-12-27`. That confirms the working tree is clean and the audit-line preservation branch exists in the owner's checkout. The archival branch was created after the uploaded ZIP snapshot, so its ref is not present inside `portfolio(10).zip`; its creation is owner-confirmed from terminal output. No fetch was performed, so current remote refs are not independently verified.

The audit's recorded commit `0291ea9` is present in the Git object database but is not an ancestor of the current `HEAD`. The two lines share merge base `ae167f9902ad080fbaf9cf1bb1dd70965c1d4970`. The current branch includes `origin/dev` commit `cfae29e` and the M4 security/resilience commits; the audit line contains seven commits not reachable from the current branch. This is a branch-lineage difference, not proof that the current implementation is wrong. The owner has now preserved the audit line under `archive/portfolio-audit-2026-12-27`. Do not merge it wholesale or prune its objects; compare any unique behavior only if a later finding requires it.

### Status vocabulary

| Status                      | Meaning                                                                                                           |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `Not started`               | No implementation work has begun.                                                                                 |
| `In progress`               | Work is actively being implemented.                                                                               |
| `Prepared`                  | A proposed implementation or patch exists, but it has not been fully validated in the owner's pinned environment. |
| `Awaiting owner validation` | The implementation is ready and the owner must run the defined local/browser/deployment acceptance checks.        |
| `Validated`                 | Acceptance criteria passed and the owner confirmed validation; supporting evidence and limitations are recorded.  |
| `Deferred`                  | Deliberately postponed until a product or technical prerequisite exists.                                          |
| `Blocked`                   | Work cannot proceed until a named dependency or decision is resolved.                                             |
| `Superseded`                | Replaced by a later decision or implementation; retained for historical traceability.                             |

A patch being prepared, syntax checks passing in an isolated environment, or a source ZIP being inspected does not by itself make a milestone `Validated`.

---

## 3. Current baseline and accepted work

### 3.1 Current source snapshot

| Item                             | Recorded value                                                                                  |
| -------------------------------- | ----------------------------------------------------------------------------------------------- |
| Latest reviewed source package   | `portfolio(10).zip` (includes `.git`; captured at the current baseline commit)                  |
| Source base commit               | `36900a27ffa1e9ffc94d7ca33a00b9b92287d3bb`                                                      |
| Current branch                   | `chore/security-&-app-resilience`                                                               |
| Audit preservation branch        | `archive/portfolio-audit-2026-12-27` contains `0291ea9`; owner-confirmed after ZIP capture      |
| Working tree                     | Clean; owner-provided `git status --short` returned no paths                                    |
| Latest owner validation evidence | `Pasted text (20270102-094313).txt` — full `npm run check` transcript                           |
| Toolchain used by owner          | Node.js `24.22.1`; npm `11.19.1`                                                                |
| Source archive policy            | 225 tracked files inspected; 0 excluded by policy                                               |
| Security audit                   | `npm audit --audit-level=high`: 0 vulnerabilities                                               |
| Vitest                           | 28 files passed; 386 tests passed; 10 skipped; 0 failed                                         |
| Coverage                         | 87.46% statements; 79.49% branches; 88.27% functions; 88.07% lines                              |
| ESLint / Prettier                | Both passed after owner ran `npm run lint:fix` and `npm run format`                             |
| Production build                 | Passed; 11 prerendered routes; static verification passed                                       |
| Performance budgets              | All configured budgets passed                                                                   |
| Playwright                       | 79 tests passed; 0 failed                                                                       |
| Next working artifact            | C-02 source-only ZIP, based on the reviewed `36900a2` source tree; `.git` intentionally omitted |

The C-01 test correction and the owner's subsequent lint/format fixes passed the complete `npm run check` sequence in the attached log. The owner then confirmed the clean working-tree state and the audit preservation branch in the actual checkout. The latest Git-inclusive snapshot identifies the baseline commit and branch, while the archival branch was created after that ZIP capture and is therefore recorded from the owner's terminal output. `verify:source-archive` still serves a separate purpose: it checks source archive policy, not live Git branch or working-tree identity. Phase 0 acceptance is closed; remaining remote-ref freshness was not checked with `git fetch`.

### 3.2 M4 Security & Application Resilience track — closed

M4 was a cross-cutting security/resilience workstream. It is complete and must remain recorded as completed work, but it does not replace the architecture audit's Phase 0–7 roadmap.

| M4 milestone | Scope                            | Status                      |
| ------------ | -------------------------------- | --------------------------- |
| M4.1         | CSP & Security Headers Hardening | Validated — owner-confirmed |
| M4.2         | Supply Chain Hardening           | Validated — owner-confirmed |
| M4.3         | Content Security Hardening       | Validated — owner-confirmed |
| M4.4         | Deployment Header Verification   | Validated — owner-confirmed |
| M4.5         | Runtime Diagnostics              | Validated — owner-confirmed |
| M4.6         | Archive & Release Hygiene        | Validated — owner-confirmed |

The submitted source archive includes the M4 implementations and their tests. The source archive does not contain the terminal logs, generated coverage report, Playwright report, or remote Deploy Preview transcript for these accepted milestones. Their status is based on the repository owner's explicit validation confirmation, not a claim that those checks were rerun during this documentation update.

### 3.3 Audit finding status against the current snapshot

This is a snapshot-based status assessment. It supersedes neither the audit's detailed evidence nor future test results; it records what is present or still missing in the current ZIP.

| Finding                                          | Original priority | Current assessment               | Remaining action                                                                                                                                                                                                                                                                                                                                                                |
| ------------------------------------------------ | ----------------: | -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F-01 — Git/release baseline                      |                P0 | Closed                           | Owner-confirmed baseline: branch `chore/security-&-app-resilience`, HEAD `36900a27ffa1e9ffc94d7ca33a00b9b92287d3bb`, clean working tree, pinned full `npm run check` passed, and the audit commit is preserved by `archive/portfolio-audit-2026-12-27`. Remote freshness was not checked with `git fetch`.                                                                      |
| F-02 — Project-specific build orchestration      |                P1 | Partially addressed              | Collection registry/discovery and route expansion exist. Extract sitemap/robots generation and define/consume an explicit published route-manifest contract.                                                                                                                                                                                                                    |
| F-03 — Listing metadata coupled to detail bodies |                P1 | Partially addressed              | Summary and body data are generated separately, but all localized detail bodies still share `project-bodies.ts`; make each detail route load only its own body module.                                                                                                                                                                                                          |
| F-04 — Duplicate and oversized tooling           |                P1 | Partially addressed              | Root command duplicates are removed and `scripts/commands/` is canonical. Further split the large deployment/static-output verifiers into cohesive tested helpers.                                                                                                                                                                                                              |
| F-05 — Hero lifecycle responsibilities           |                P1 | Partially addressed              | The host is feature-owned and delegates anchor/eligibility/state work. Review duplicate/overlapping state, make required lifecycle contracts explicit, and measure `preserveDrawingBuffer` on representative devices.                                                                                                                                                           |
| F-06 — CSP/security headers                      |                P1 | Addressed by M4 track            | Keep the M4 policy and deployment checks maintained. Production-origin verification remains a release/deployment check, separate from Deploy Preview acceptance.                                                                                                                                                                                                                |
| F-07 — i18n namespace organization               |                P2 | Partially addressed              | `common`, `home`, `projects`, and `about` namespaces and key-shape parity tests exist. Revisit per-feature file/lazy loading only when bundle size or new feature complexity justifies it.                                                                                                                                                                                      |
| F-08 — Home/Navbar composition                   |                P2 | Partially addressed              | Home hero logic and feature data are organized, but the route still composes several sections and Navbar remains a multi-responsibility component. Extract before adding further major UI sections.                                                                                                                                                                             |
| F-09 — Project detail route-level 404            |                P2 | Validated by C-01                | The route loader and clientLoader use an explicit 404 contract. The corrected read-model unit test and both static-host/client-navigation invalid-slug E2E checks passed in the full owner quality gate.                                                                                                                                                                        |
| F-10 — Test strategy and coverage                |                P2 | Partially addressed              | The owner-provided full gate reports 28 Vitest files, 386 passed, 10 skipped, and 79 Playwright tests passed. Coverage is 87.46% statements / 79.49% branches / 88.27% functions / 88.07% lines. Skip reasons are not visible in the aggregate log; CI remains Chromium-only and Vitest has no coverage thresholds. Decide those separately based on risk and maintenance cost. |
| F-11 — Documentation drift                       |                P2 | Partially addressed              | The docs index and architecture/performance guides have been updated to remove stale implementation-document references, and M4.6 acceptance text is corrected. The owner confirms these documentation changes were committed after the last ZIP capture; the resulting commit identity and latest roadmap snapshot still need to be re-captured.                               |
| F-12 — Runtime contracts                         |                P3 | Partially addressed              | Theme-store `dispose()` exists and is tested. `useHeroSceneStatus()` still silently returns a no-op setter when its provider is missing; decide and enforce the provider contract.                                                                                                                                                                                              |
| F-13 — Accessibility lint suppression            |                P2 | Fix prepared; validation pending | C-02 sets both `jsx-a11y/click-events-have-key-events` and `jsx-a11y/no-static-element-interactions` to `error` for app source. Source scan found one `onClick` on a native `<button>` in `ThemeToggle` and no static-element interaction handlers. ESLint must be run in the owner pinned environment to accept the change.                                                    |

### 3.4 Current Phase status

| Phase | Name                                        | Status        | Reason                                                                                                                                                                                                                 |
| ----- | ------------------------------------------- | ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0     | Establish a trustworthy baseline            | `Validated`   | Owner-confirmed branch `chore/security-&-app-resilience`, HEAD `36900a27ffa1e9ffc94d7ca33a00b9b92287d3bb`, clean working tree, preserved audit branch, and full pinned quality gate. Remote freshness was not checked. |
| 1     | Tooling single-source-of-truth cleanup      | `In progress` | Legacy root command duplicates are gone; the largest command files still mix orchestration and substantial verification logic.                                                                                         |
| 2     | Generalize content and route manifests      | `In progress` | Collection registry/discovery and summary/body split exist; route metadata generation and route-specific body modules are incomplete.                                                                                  |
| 3     | Simplify Nexus Operator lifecycle internals | `In progress` | Feature ownership, hooks, and a reducer exist; state/contract and physical-device performance acceptance remain.                                                                                                       |
| 4     | Feature-oriented UI and i18n                | `In progress` | Translation namespaces and feature folders exist; Home/Navbar composition and the C-02 accessibility-rule acceptance remain. Defer further extraction until a real UI change needs it.                                 |
| 5     | Blog collection                             | `Deferred`    | Start only after a decision to publish a blog and agreement on editorial requirements.                                                                                                                                 |
| 6     | Digital product catalogue                   | `Deferred`    | Start only after concrete products, public metadata, commercial ownership, pricing, and fulfilment requirements are defined.                                                                                           |
| 7     | Checkout, orders, and payment               | `Deferred`    | Start only when accepting money is a real requirement. This is a security gate before the first real transaction, not a speculative scaffold.                                                                          |

---

## 4. Execution roadmap

The order below follows the architecture audit. Cross-cutting corrections F-09 and F-13 should be handled early in the baseline/corrective stage so incorrect route semantics and globally suppressed accessibility rules do not become embedded in later UI work.

## Phase 0 — Establish a trustworthy baseline (P0)

**Objective:** know exactly which code is authoritative before more refactoring. This phase closes the risk identified by F-01.

### Work items

- **0.1 Capture local Git state — completed.** The latest inspected checkout snapshot identifies branch `chore/security-&-app-resilience` and HEAD `36900a27ffa1e9ffc94d7ca33a00b9b92287d3bb`. The owner supplied post-snapshot terminal output confirming the current working tree is clean.
- **0.2 Reconcile the snapshot — completed.** C-01 implementation and test correction are included in the owner-validated source baseline. The owner reports a clean working tree after committing. The archive branch preserves audit commit `0291ea9`; the old audit line was not merged.
- **0.3 Confirm toolchain and full baseline — completed, owner-validated 2 January 2027.** Node.js `24.22.1` and npm `11.19.1` were verified. The complete `npm run check` chain passed: source-archive policy, zero high-severity audit findings, content generation, React Router typegen, TypeScript, Vitest, ESLint, Prettier, production build, security headers, performance/hero-model/static verification, and built Playwright E2E. See ROADMAP-05 for counts and metrics.
- **0.4 Preserve evidence — completed with one follow-up note.** The attached log records 28 Vitest files passed, 386 tests passed, 10 skipped, coverage figures, 79 Playwright tests passed, 11 prerendered routes, static verification, performance budgets, toolchain, and zero npm audit vulnerabilities. The aggregate log does not identify why the 10 tests are skipped; inspect their declarations separately without blocking Phase 0 closure.
- **0.5 Reconcile docs — completed in ROADMAP-06.** C-01 acceptance, Git baseline evidence, archival branch confirmation, and C-02 implementation status are recorded in this roadmap.
- **0.6 Close the baseline — completed, owner-confirmed.** The owner supplied `git status --short` with no output, and `git branch --contains 0291ea9` listed `archive/portfolio-audit-2026-12-27`. The `portfolio(10).zip` metadata identifies HEAD `36900a27ffa1e9ffc94d7ca33a00b9b92287d3bb` on `chore/security-&-app-resilience`. The archive ref was created after the ZIP capture and is confirmed by the owner terminal output.

### Acceptance criteria

- the owner can identify the exact branch and commit being used;
- all intentional changes are committed or deliberately isolated;
- no stale/duplicate patch is applied;
- the pinned `npm run check` passes on the same checkout;
- baseline test/build/performance evidence is recorded with date and toolchain;
- the working tree is clean after the baseline commit.

**Exit output:** a recorded baseline commit and a checkpoint entry that names the source snapshot, branch, HEAD, toolchain, quality-gate result, and remaining known limitations.

## Early corrective items — route semantics and accessibility

These are small correctness fixes. They do not justify a separate architecture phase, but they should be closed before broad UI expansion.

### C-01 — Explicit project route-level 404 (F-09)

**Status: Validated — owner-confirmed, 2 January 2027.**

- `resolveProjectParams()` validates the locale and slug against the lightweight project summary index and throws `new Response("Project not found.", { status: 404 })` when the route is invalid.
- The build-time `loader` validates the summary, then resolves the full project body for prerendering. The client-side `clientLoader` validates against the summary index and calls `serverLoader()` to reuse the generated prerender `.data` payload; it does not import every project body into the client just to check whether a slug exists.
- This split follows React Router's `ssr: false` + prerender contract: route `loader` functions run during the build, while a `clientLoader` handles subsequent client-side navigation. See [Pre-rendering](https://reactrouter.com/how-to/pre-rendering) and [Data Loading](https://reactrouter.com/start/framework/data-loading).
- The component-level 404-looking fallback was removed so the existing root `ErrorBoundary` owns the localized not-found presentation and `noindex` metadata.
- A Playwright test exercises client-side navigation to an invalid project slug for EN and ID and asserts localized error UI plus `noindex`.
- Existing direct static-host tests for unknown project slugs remain unchanged and continue to assert HTTP 404.

**Acceptance:** invalid project slugs are represented as a real route not-found condition; valid localized detail routes are unchanged; client-side navigation renders the shared 404 boundary; direct HTTP unknown URLs still return 404. The corrected `tests/project-read-model.test.ts` passed. The full Playwright run passed both direct static-host invalid-slug handling and client-side navigation to the shared route 404 boundary for the C-01 coverage. The full pinned `npm run check` passed with 79/79 Playwright tests and 386/386 executed Vitest tests passing (10 skipped).

### C-02 — Restore accessibility interaction lint rules (F-13)

**Status: Implementation prepared; owner validation pending — 2 January 2027.**

- Re-enable `jsx-a11y/click-events-have-key-events` and `jsx-a11y/no-static-element-interactions` as `error` for application source in `eslint.config.ts`.
- Run ESLint and fix controls with semantic elements (`button`, `a`, or appropriate form controls) and keyboard behavior.
- Source scan after enabling the rules found one JSX click handler, on the native `<button>` in `app/components/ui/ThemeToggle.tsx`; no `div`/`span`/other static-element click or mouse handlers were found in `app/`. No UI markup change or exception was needed. Use narrow, justified file/line exceptions only if a future genuine case requires one; do not disable the rules globally again.
- Retain axe browser checks and keyboard-focused testing.

**Acceptance:** both rules are configured as `error` for app source; no unjustified static-element interaction handlers remain; owner `npm run lint`, relevant accessibility E2E, and full `npm run check` pass. C-02 remains awaiting owner validation until those commands run on Node.js 24.22.1/npm 11.19.1.

## Phase 1 — Tooling single-source-of-truth cleanup (P1)

**Objective:** make repository commands easy to find, test, and maintain.

### Work items

- **1.1 Canonical command path.** Keep `scripts/commands/` as the only CLI entry-point directory. The current snapshot already removed old root-level `.mjs` command copies; verify no stale references remain in docs, CI, or helper scripts.
- **1.2 Keep command files orchestration-focused.** `verify-deployment.mjs` and `verify-static-output.mjs` are still large. Extract cohesive responsibilities such as request planning, per-resource assertions, sitemap/metadata checks, route checks, and report aggregation into small helpers under `scripts/lib/` where they have independent contracts.
- **1.3 Test the extracted logic.** Prefer pure functions with explicit input/output and deterministic fixtures. Keep network/process exit behavior in the CLI boundary.
- **1.4 Update package scripts and documentation.** Each npm command must have one canonical implementation and a documented purpose.
- **1.5 Add architecture-boundary coverage only where useful.** The existing `architecture-boundaries.test.ts` and tooling-layout tests should guard real dependency direction and stale paths without encoding every folder name as a brittle rule.

### Acceptance criteria

- one canonical executable path per command;
- no stale references to retired scripts;
- command files parse arguments, orchestrate helpers, report, and exit rather than owning every policy;
- extracted helpers have focused tests;
- `npm run check` and CI pass without changing command behavior.

**Non-goal:** do not split a command into dozens of tiny files or build a generic CLI framework.

## Phase 2 — Generalize content and route manifests (P1)

**Objective:** prepare the static content pipeline for a second collection without making Projects generic or changing current public URLs.

### Work items

- **2.1 Keep collection ownership explicit.** `scripts/content/collection-registry.mjs` currently registers Projects. Retain Projects as the only active collection until another feature is approved. Blog and products must have separate schemas and compilers.
- **2.2 Define a published route-manifest contract.** The manifest should describe collection identity, route template, localized published paths, locale policy, indexability, and the relevant generated detail module. Do not infer the resource type from a parameter named `slug` alone.
- **2.3 Extract sitemap generation.** Move sitemap XML serialization and alternate/hreflang selection out of `react-router.config.ts` into a dedicated, testable module that consumes published indexable URLs.
- **2.4 Extract robots generation.** Move robots output into a dedicated module with a clear no-site-origin behavior and test coverage.
- **2.5 Keep React Router config thin.** It should adapt the collection/route manifest to the router prerender API and delegate deployment metadata generation.
- **2.6 Finish per-detail body splitting.** The current generator writes `projects.ts` and one aggregate `project-bodies.ts`. Replace the aggregate detail-body payload with route-specific generated modules or an equivalent lazy mapping so opening one case study does not require importing every other case-study body. The index must continue to own title, summary, tags, locale, and cover metadata.
- **2.7 Preserve static SEO and route behavior.** Keep current `/en` and `/id` URLs, canonical, hreflang, sitemap, robots, static 404, and prerendered HTML content.

### Acceptance criteria

- route expansion is driven by explicit collection descriptors/manifests;
- sitemap consumes published/indexable route data and contains correct localized alternates;
- `react-router.config.ts` does not own filesystem discovery or XML serialization;
- Home and Projects listing graphs contain summary data only;
- each detail route loads its own body data rather than all project bodies;
- prerendered detail HTML still contains the complete case study for SEO and no-JavaScript use;
- existing URLs and static-routing/SEO E2E tests remain unchanged in behavior.

**Non-goal:** do not create a generic CMS/plugin framework or add Blog during this phase.

## Phase 3 — Simplify Nexus Operator lifecycle internals (P1)

**Objective:** retain the current persistent, optional Canvas behavior while making its lifecycle easier to reason about and test.

### Work items

- **3.1 Preserve behavior first.** Use the existing scene unit tests and Playwright suites as the baseline. Do not combine a visual redesign with lifecycle refactoring.
- **3.2 Review anchor state.** Inspect `useHeroSceneAnchor` for duplicated facts such as `anchorVisible` and `isInView`; keep one authoritative state where values represent the same condition.
- **3.3 Review lifecycle transitions.** `scene-state.ts` already provides a reducer. Ensure the reducer defines valid transitions and impossible combinations cannot occur. Use a discriminated status only where it simplifies the actual state model; keep orthogonal facts such as viewport class and quality separate.
- **3.4 Enforce required provider contracts.** `useHeroSceneStatus()` currently returns a no-op setter when its provider is absent. Decide whether the provider is mandatory; if so, throw a clear error instead of masking a composition defect.
- **3.5 Keep observer ownership explicit.** Verify cleanup for IntersectionObserver, ResizeObserver, MutationObserver, media-query listeners, network signals, animation frames, and timers on route changes and unmount.
- **3.6 Clarify WebGL capability policy.** The real Canvas/ErrorBoundary and context-loss path should be authoritative. Remove stale placeholder capability flags or document their exact role.
- **3.7 Measure `preserveDrawingBuffer`.** Compare transition correctness and renderer cost with and without it in supported browsers and representative physical devices. Retain it only if the actual View Transition snapshot requirement justifies its cost.
- **3.8 Preserve static fallback.** Reduced motion, unsupported WebGL, context loss, first-frame timeout, scene errors, and constrained devices must keep meaningful page content available.

### Acceptance criteria

- one persistent Canvas contract remains intact;
- route-away/return does not create duplicate contexts or render loops;
- no observer/listener/timer survives its owning lifecycle;
- loading, ready, failure, context loss, and timeout states have explicit tested transitions;
- reduced-motion and unsupported-device paths retain the static fallback;
- no regression in first-frame readiness, View Transitions, responsive layout, or route persistence;
- physical/browser evidence for `preserveDrawingBuffer` is recorded with device/browser and method.

## Phase 4 — Feature-oriented UI and i18n (P2)

**Objective:** keep presentation components small enough to evolve as the site grows, without moving files for naming consistency alone.

### Work items

- **4.1 Home sections.** Before adding another major homepage section, extract the existing hero, featured-projects, capabilities, and approach sections into focused components under the Home feature. Keep route-level metadata and page composition in the route.
- **4.2 Navbar responsibilities.** Keep shared navigation items and active-route rules separate from desktop/mobile presentation. Split desktop and mobile view components only when their interaction/markup contracts meaningfully diverge.
- **4.3 Feature translations.** Current `common`, `home`, `projects`, and `about` namespaces are a good start. Add a namespace when a real feature needs one; do not move all current copy merely for folder symmetry.
- **4.4 Locale parity.** Keep EN/ID translation-key structure parity tests. Add typed helpers if feature key growth makes errors likely.
- **4.5 Bundle strategy.** Measure the locale resource cost before lazy-loading language files or namespaces. Do not add dynamic loading without a measurable benefit.
- **4.6 Accessibility correction.** Close C-02 and preserve keyboard/axe coverage as components are extracted.
- **4.7 Public import boundaries.** Document the public exports for a feature only when another feature actually needs to depend on it.

### Acceptance criteria

- existing routes, visuals, responsive behavior, active nav states, and EN/ID labels remain stable;
- each extracted component has one clear presentation responsibility;
- translation namespaces have parity and are owned by the relevant feature;
- interactive controls retain semantic HTML and keyboard behavior;
- no architecture scaffolding is added without a concrete dependency.

## Phase 5 — Blog as a new content collection (conditional, P2)

**Entry condition:** explicit decision to publish a blog and agreement on its audience, editorial cadence, language coverage, and publication workflow.

### Work items

- define a blog-specific frontmatter schema: title, slug, summary/excerpt, publication/update dates, author/byline, tags/categories, locale relationship, draft/published state, cover/social image, alt text, canonical/SEO metadata;
- decide whether translations must be paired or may be published independently;
- compile and validate blog content independently from Projects;
- emit a lightweight post index separately from per-post body modules;
- add `/:lang/blog` and `/:lang/blog/:slug` with SSG, canonical/hreflang, structured data, and sitemap rules;
- add RSS/Atom when there is a real publishing cadence;
- keep category/tag routes out of the first release unless the amount of content justifies them.

### Acceptance criteria

- adding a post does not require adding a route component;
- drafts never appear in public prerender output or sitemap;
- locale canonical/hreflang relationships are correct;
- list pages do not import unrelated article bodies;
- content, SEO, and static-routing tests cover published and unpublished states.

## Phase 6 — Public digital product catalogue (conditional, P2)

**Entry condition:** at least one concrete digital product is defined, with ownership, versioning, pricing display, licensing, fulfilment, support, and refund requirements understood.

### Work items

- define a public presentation schema separately from private commercial data;
- define product ID/slug, title, localized description, status, version, preview assets, and public price label where appropriate;
- define the authoritative source of price, currency, purchasability, discounts, licence rules, and fulfilment on the server side;
- create localized static list/detail pages and their SEO data;
- ensure secrets, private download URLs, entitlements, and internal provider references never enter generated client modules;
- document product support, update, refund, and fulfilment policies.

### Acceptance criteria

- static output contains no secret or private download credential;
- client-provided price or purchase state is never trusted by a server checkout endpoint;
- product metadata, locale, status, and public price display are testable separately from commercial truth;
- public catalogue content can remain SSG-first.

## Phase 7 — Checkout, orders, and payments (conditional, P1 security gate)

**Entry condition:** the project is intentionally going to accept money. Do not create a payment backend before product, fulfilment, operational, and legal requirements are understood.

### Work items

- choose a provider based on Indonesian payment methods, fees, settlement, refund behavior, support, and business/legal requirements;
- add server-side checkout session creation and trusted product/price lookup;
- keep gateway credentials server-only; never use `VITE_*` for secrets;
- verify provider webhook signatures against the raw request body;
- persist order state and provider event identity in a real datastore;
- make webhook processing idempotent and safe for duplicate/out-of-order events;
- grant entitlements only after trusted provider confirmation;
- protect private downloads with entitlement checks or short-lived signed URLs;
- add rate limits, request/origin/CSRF controls appropriate to the chosen session design, audit logs, retries, refunds, and operational alerts;
- test pending, paid, failed, cancelled, refunded, duplicate-event, forged-return-URL, and provider-outage flows.

### Acceptance criteria

- secrets exist only in server-side configuration;
- amount, currency, and discounts come from trusted server data;
- a success URL cannot mark an order paid or release a product;
- duplicate or out-of-order webhooks cannot double-fulfil;
- private downloads require a verified entitlement;
- failure, cancellation, refund, retry, and outage paths are tested before the first real transaction.

---

## 5. Cross-cutting release and quality gates

These gates apply to every implementation checkpoint, not only the phase where a feature was introduced.

### Local quality gate

Use the project's pinned runtime. The expected values are Node.js `24.22.1` and npm `11.19.1`.

```bash
node --version
npm --version
npm ci
npm run verify:toolchain
npm run check
```

`npm run check` is the authoritative configured gate for this repository. A checkpoint report must record whether it completed, the test totals, skipped tests and reasons, typecheck/lint/format outcomes, build/prerender outcome, and any failure. Never convert a partial syntax check into a full quality-gate pass.

### Browser and physical-device validation

- Playwright runs against freshly built static output, not an arbitrary development server.
- A browser test skip (for example, unavailable WebGL 2) must be reported as a skip, not as proof that the skipped behavior passed.
- Keyboard operation, reduced motion, zoom/reflow, responsive behavior, and accessibility checks remain explicit.
- Physical-device testing is required for claims about GPU cost, thermals, real mobile scrolling, or the `preserveDrawingBuffer` trade-off.
- Chromium-only CI does not establish Firefox/WebKit compatibility. Add those browsers when release risk and maintenance cost justify the matrix.

### Deployment and release validation

- validate an HTTPS Netlify Deploy Preview with `npm run verify:deployment -- --url <preview-origin>`;
- after release, run the same verifier or a focused equivalent against the production origin;
- check real HTTP 404 behavior, redirects, HSTS/security headers, canonical/hreflang metadata, sitemap/robots, assets, and caching;
- run `npm run archive:source` only from the intended clean committed Git tree;
- verify the SHA-256 sidecar and preserve the archive identifier/commit hash with the release record;
- keep deployment verification separate from source archive verification.

A passing local `npm run check` does not prove production deployment success, Search Console indexing, complete WCAG conformance, or physical-device performance.

---

## 6. Checkpoint and documentation update protocol

This roadmap is a living document. Update it at every completed implementation checkpoint and at every owner-validated milestone. Do not wait until an entire phase is finished.

### Required updates at each checkpoint

1. **Snapshot identity:** record the new source archive filename, archive identifier/commit SHA when available, and whether `.git` is included. If the ZIP omits `.git`, record that branch and working-tree state must come from the local checkout.
2. **Scope:** identify the phase/work-item IDs and audit finding IDs addressed. List files or subsystems changed.
3. **Implementation status:** mark each work item `Prepared`, `Awaiting owner validation`, or `Validated` accurately.
4. **Automated evidence:** record exact commands, runtime versions, outcomes, test totals, skipped tests/reasons, coverage thresholds/results, build/prerender route count, and generated artifact checks.
5. **Manual/browser/deployment evidence:** record browser, viewport/device, Deploy Preview or production scope, and the exact behaviors checked. Do not record secrets or private URLs in public docs.
6. **Regression and limitations:** note behavior intentionally unchanged, known gaps, failures, deferred items, and any claim that could not be independently reproduced.
7. **Documentation synchronization:** update the relevant feature document and ADR when implementation/architecture behavior changes; update this roadmap's phase table, finding table, current next step, and checkpoint history.
8. **Next action:** choose one bounded next milestone. Do not create a new milestone number merely to continue work.

### Acceptance rule

A checkpoint becomes `Validated` only after its stated acceptance criteria pass on the owner's actual project checkout or on the specified target environment and the owner confirms the result. When the model only inspects source code or runs isolated checks, record that separately and leave full validation pending.

### Checkpoint record template

Copy this structure for each new record in the history below:

```text
Checkpoint ID:
Date:
Phase / work items:
Audit findings addressed:
Source snapshot:
Archive identifier / commit SHA:
Branch and working-tree status (from local Git checkout):
Toolchain:
Commands executed and results:
Vitest / Playwright totals and skips:
Build / prerender / bundle / performance results:
Manual / browser / device / deployment evidence:
Files and docs updated:
Known limitations / deferred findings:
Acceptance status:
Next checkpoint:
```

The owner should provide the updated source snapshot and validation output when a checkpoint is complete. The roadmap and relevant technical documents will then be updated against that exact snapshot; prior snapshots remain historical references.

---

## 7. Checkpoint history

| Checkpoint | Date                       | Scope                                                                                 | Result                                                      | Evidence / limitations                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| ---------- | -------------------------- | ------------------------------------------------------------------------------------- | ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| M4.1–M4.3  | December 2026–January 2027 | CSP/security headers, supply chain, content security                                  | Validated — owner-confirmed                                 | Current repository includes the implementations and tests; detailed acceptance status is recorded in the security documentation.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| M4.4       | 1 January 2027             | Deployment header verification                                                        | Validated — owner-confirmed                                 | Full local quality gate and HTTPS Netlify Deploy Preview validation confirmed by the owner; execution logs are not embedded in the current ZIP.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| M4.5       | 1 January 2027             | Runtime diagnostics                                                                   | Validated — owner-confirmed                                 | Full local and browser validation confirmed by the owner; execution logs/coverage/Playwright reports are not embedded in the current ZIP.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| M4.6       | 1 January 2027             | Archive and release hygiene                                                           | Validated — owner-confirmed                                 | Full local quality gate, generated source archive, checksum, and dirty-tree rejection validation confirmed by the owner; the latest source ZIP carries archive identifier `9b131f77c158053229e437c79e93c65f9c1e1c25`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ROADMAP-00 | 1 January 2027             | Create the audit-aligned execution plan and synchronize documentation                 | Prepared / documentation checkpoint                         | Previous codebase snapshot inspected; docs and roadmap prepared. Full project quality gate was not rerun.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| ROADMAP-01 | 2 January 2027             | Phase 0.1 — capture Git identity and reconcile the supplied working-checkout snapshot | Captured; Phase 0 remains in progress                       | `portfolio(9).zip` includes `.git`. Branch `chore/security-&-app-resilience`, HEAD `9b131f77c158053229e437c79e93c65f9c1e1c25`, tracking refs 0/0, six modified docs, one untracked roadmap, no source-code diff. Audit commit `0291ea9` is not an ancestor (common base `ae167f9`); 7 commits are unique to the audit line. Owner later confirmed a docs commit; its resulting identity was not supplied.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| ROADMAP-02 | 2 January 2027             | Phase 0.3 — diagnose the single Playwright failure in runtime diagnostics             | Owner-confirmed solved                                      | The test-only init-script listener probe and `page.waitForFunction` are present in the latest source snapshot. The owner confirms the failure is solved. The successful test/full-gate transcript was not attached. No production diagnostics behavior was changed.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| ROADMAP-03 | 2 January 2027             | C-01 — implement explicit project route-level 404                                     | Prepared; owner validation pending                          | Latest source archive identifies commit `06b97d8fe660d06b7663557beda7d55d1faba115`. The build-time loader throws HTTP 404 for invalid records; clientLoader checks the summary index and reuses prerendered route data; the local fallback is removed; EN/ID client-navigation assertions were added. Direct static-host 404 tests remain. ZIP has no `.git`, so branch and live working-tree state are not independently inspectable.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| ROADMAP-04 | 2 January 2027             | C-01 — correct stale project read-model test after loader contract change             | Fix prepared; rerun pending                                 | User log: toolchain `24.22.1`/`11.19.1`, source-archive policy, `npm audit`, content generation, React Router typegen, and `tsc --noEmit` passed. Vitest reported 27 files passed, 1 failed; 385 tests passed, 1 failed, 10 skipped. Failure: `tests/project-read-model.test.ts` expected `getProjectDetailBySlug(params.lang, params.slug)`, while the new route intentionally resolves params first and calls `getProjectDetailBySlug(lang, slug)`. Lint, format, build, and built E2E were not reached. Updated the structural test to check resolver, loader, 404 response, and clientLoader contract.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ROADMAP-05 | 2 January 2027             | C-01 — full pinned quality-gate acceptance                                            | Validated — owner-confirmed                                 | Owner log: Node.js 24.22.1/npm 11.19.1; source archive policy inspected 225 tracked files / 0 excluded; `npm audit --audit-level=high` found 0 vulnerabilities; content generation, React Router typegen, and `tsc --noEmit` passed; Vitest 28 files passed, 386 tests passed, 10 skipped; coverage 87.46% statements, 79.49% branches, 88.27% functions, 88.07% lines; ESLint and Prettier check passed after owner ran `npm run lint:fix` and `npm run format`; production build, security header generation, performance budgets, GLB verification, and static output checks passed; 11 prerendered routes; Playwright 79/79 passed, including runtime diagnostics and static/client-side invalid-project 404 tests. A non-blocking Vite chunk-size warning remains for the lazy `HeroSceneCanvas` chunk (1,012.24 kB minified / 269.43 kB gzip); the configured lazy hero budget passed at 308.9 KiB / 360 KiB gzip. Ten Vitest skips are listed without reasons in the attached summary. At the time of that log, post-fix Git branch/HEAD were not yet re-captured; ROADMAP-06 closes that gap using `portfolio(10).zip` plus owner terminal confirmation. |
| ROADMAP-06 | 2 January 2027             | Phase 0.6 closure; C-02 — restore accessibility interaction rules (F-13)              | Phase 0 validated; C-02 prepared, awaiting owner validation | Owner terminal output confirms `git status --short` is empty and `git branch --contains 0291ea9` lists `archive/portfolio-audit-2026-12-27`. `portfolio(10).zip` identifies HEAD `36900a27ffa1e9ffc94d7ca33a00b9b92287d3bb` on `chore/security-&-app-resilience`. Phase 0 acceptance is complete. C-02 changes `eslint.config.ts` so both JSX-a11y interaction rules are `error` for app source. Repository source scan found only `ThemeToggle`'s `onClick` on a native `<button>` and no static-element interaction handler in `app/`. No ESLint binary/dependencies or pinned Node 24.22.1 are available in the audit container, so lint and full checks remain owner validation. Next: run `npm run lint`, focused accessibility Playwright, and `npm run check`.                                                                                                                                                                                                                                                                                                                                                                                            |

---

## 8. Immediate next checkpoint

**Next: owner validation of C-02 — Restore accessibility interaction lint rules (F-13).**

Phase 0 is closed using the `portfolio(10).zip` Git metadata and the owner's local Git confirmation: branch `chore/security-&-app-resilience`, HEAD `36900a27ffa1e9ffc94d7ca33a00b9b92287d3bb`, clean working tree, and `archive/portfolio-audit-2026-12-27` preserving the audit commit. No source changes were made for Phase 0 closure itself.

C-02 implementation is prepared in the latest C-02 source package. Before acceptance, apply the patch to the matching checkout and run:

```bash
npm run verify:toolchain
npm run lint
npm run build
npx playwright test tests/e2e/accessibility.spec.ts
npm run check
```

Use Node.js `24.22.1` and npm `11.19.1`. The full `npm run check` includes ESLint, Prettier, production build, static verification, and the complete built Playwright suite. Record every failure/skip and do not run lint fixes blindly if a rule flags a real interactive pattern; inspect the element and use native semantics first.

If C-02 passes, commit it, capture the new HEAD and clean status, update the roadmap to `Validated`, then proceed with Phase 1 tooling decomposition. Phase 2 continues in the audit's order. Phase 3 follows once the build/content foundation is stable. Phase 4 remains incremental. Phases 5–7 stay deferred until product decisions justify them.
---

## 9. Explicit non-goals

Unless a concrete requirement changes, do not:

- replace SSG-first public editorial routes with runtime SSR;
- introduce a backend, database, authentication, cart, or payment integration before a real product requirement;
- create microservices, a generic plugin architecture, or a generic CMS abstraction;
- add a global state library solely for future possibilities;
- create repository classes for static Markdown content;
- move all code to a target folder tree just to match a diagram;
- add every browser to every CI run without evaluating runtime and maintenance cost;
- claim full accessibility, security, SEO indexing, or physical-device performance from a single automated test pass.

The target is a small, reliable system whose complexity is proportional to the actual portfolio and its approved features.
