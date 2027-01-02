# Portfolio Project Roadmap and Engineering Checkpoint Log

**Document role:** living project roadmap and acceptance ledger
**Last updated:** 2 January 2027 — ROADMAP-02
**Primary architecture reference:** `Portfolio Codebase Architecture & Engineering Audit` dated 27 December 2026
**Current source snapshot:** `portfolio(9).zip`
**Current snapshot identifier:** Git HEAD `9b131f77c158053229e437c79e93c65f9c1e1c25`
**Current roadmap position:** Phase 0 — Repository Baseline Reconciliation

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

The 2 January 2027 upload `portfolio(9).zip` includes the `.git` directory and the working-tree snapshot. Its Git metadata can therefore be inspected directly. The recorded branch and status below describe the uploaded checkout at capture time; they do not prove that GitHub's remote refs are still current because no fetch was performed. Earlier source-only ZIPs did not contain `.git`, so their branch and working-tree state remain unknown.

The audit's recorded commit `0291ea9` is present in this Git object database but is not an ancestor of the current `HEAD`. The two lines share merge base `ae167f9902ad080fbaf9cf1bb1dd70965c1d4970`. The current branch includes `origin/dev` commit `cfae29e` and the M4 security/resilience commits; the audit line contains seven commits not reachable from the current branch. This is a branch-lineage difference, not proof that the current implementation is wrong. Do not merge or discard the old line blindly. Preserve its commit history and compare its unique behavior with the current feature-based implementation before any garbage collection or branch cleanup.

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

| Item                                    | Recorded value                                                                                                                                         |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Uploaded source                         | `portfolio(9).zip`                                                                                                                                     |
| Snapshot ZIP size / entries             | 25 MB / 2,198 entries (including directory entries)                                                                                                    |
| ZIP SHA-256                             | `795581b5ee7ecbc7834e4fc21440813fe458f00031f9342df80c1f4fcfb7d115`                                                                                     |
| Git metadata in ZIP                     | Included (`.git` present)                                                                                                                              |
| Branch                                  | `chore/security-&-app-resilience`                                                                                                                      |
| HEAD                                    | `9b131f77c158053229e437c79e93c65f9c1e1c25` — `feat: implement source archive creation and verification process`                                        |
| Upstream tracking ref                   | `origin/chore/security-&-app-resilience`; bundled local refs report 0 ahead / 0 behind                                                                 |
| Working tree at last inspected ZIP      | 6 modified documentation files; 1 untracked file (`docs/project-roadmap.md`); no staged changes                                                        |
| Owner-reported update after capture     | User confirms documentation changes were committed and `npm run check` was run; new commit SHA and post-commit `git status` have not yet been supplied |
| Source-code diff at last inspected ZIP  | No tracked application, script, config, test, or asset changes; the diff was documentation-only                                                        |
| Ignored local artifacts included in ZIP | `.netlify`, `.react-router`, `app/generated`, `build`, `coverage`, `test-results`; these are ignored and not Git-tracked                               |
| Dependencies                            | `node_modules` absent                                                                                                                                  |
| Pinned project toolchain                | Node.js `24.22.1`; npm `11.19.1`                                                                                                                       |
| Inspection environment                  | Node.js `22.16.0`; npm `10.9.2`                                                                                                                        |
| Latest full validation claim            | Owner-confirmed through M4.6; original terminal logs are not embedded in the ZIP                                                                       |

`git diff --check` passes. The bundled `git fsck --full --no-reflogs --connectivity-only` completed without missing/corrupt-object diagnostics but reported 61 dangling commits, 143 dangling blobs, and 11 dangling trees. The audit commit `0291ea9` is among the commits not reachable from the current branch. Dangling objects may contain recoverable history; do not run destructive pruning/garbage collection until the old branch line has been reviewed and any required commit has been given a durable ref.

The current source also contains the main behavior from the earlier WebGL/responsive fixes: `PersistentHeroSceneHost` provides an eight-second render-ready timeout and static fallback; `HeroSceneCanvas` handles first-frame/context-loss unavailability; `tests/e2e/navigation-responsive.spec.ts` checks horizontal overflow over eight route variants and seven viewport widths. This is source-level presence only. The Playwright tests were not run in this inspection, and a dedicated forced first-frame-timeout E2E case was not found in `tests/e2e/hero-scene.spec.ts`.

The ZIP is a full working-checkout snapshot, not the clean distributable archive generated by `npm run archive:source`. The ignored build/test artifacts above are present in this handoff ZIP but are excluded from official Git source archives by `.gitattributes`. The source ZIP was extracted successfully and passed `unzip -t`; this remains a source/Git inspection, not a fresh full project quality gate.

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

| Finding                                          | Original priority | Current assessment    | Remaining action                                                                                                                                                                                                                                                                                                                                                                                                     |
| ------------------------------------------------ | ----------------: | --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F-01 — Git/release baseline                      |                P0 | Partially reconciled  | The last inspected archive records branch/HEAD and the pre-commit working tree. The owner subsequently confirmed the documentation commit and ran `npm run check`, but the resulting commit SHA, clean working tree, and audit-line preservation ref have not been re-captured. The full quality gate currently has one reported Playwright failure.                                                                 |
| F-02 — Project-specific build orchestration      |                P1 | Partially addressed   | Collection registry/discovery and route expansion exist. Extract sitemap/robots generation and define/consume an explicit published route-manifest contract.                                                                                                                                                                                                                                                         |
| F-03 — Listing metadata coupled to detail bodies |                P1 | Partially addressed   | Summary and body data are generated separately, but all localized detail bodies still share `project-bodies.ts`; make each detail route load only its own body module.                                                                                                                                                                                                                                               |
| F-04 — Duplicate and oversized tooling           |                P1 | Partially addressed   | Root command duplicates are removed and `scripts/commands/` is canonical. Further split the large deployment/static-output verifiers into cohesive tested helpers.                                                                                                                                                                                                                                                   |
| F-05 — Hero lifecycle responsibilities           |                P1 | Partially addressed   | The host is feature-owned and delegates anchor/eligibility/state work. Review duplicate/overlapping state, make required lifecycle contracts explicit, and measure `preserveDrawingBuffer` on representative devices.                                                                                                                                                                                                |
| F-06 — CSP/security headers                      |                P1 | Addressed by M4 track | Keep the M4 policy and deployment checks maintained. Production-origin verification remains a release/deployment check, separate from Deploy Preview acceptance.                                                                                                                                                                                                                                                     |
| F-07 — i18n namespace organization               |                P2 | Partially addressed   | `common`, `home`, `projects`, and `about` namespaces and key-shape parity tests exist. Revisit per-feature file/lazy loading only when bundle size or new feature complexity justifies it.                                                                                                                                                                                                                           |
| F-08 — Home/Navbar composition                   |                P2 | Partially addressed   | Home hero logic and feature data are organized, but the route still composes several sections and Navbar remains a multi-responsibility component. Extract before adding further major UI sections.                                                                                                                                                                                                                  |
| F-09 — Project detail route-level 404            |                P2 | Open                  | The detail loader returns `null` and the component renders 404-looking content. Use an explicit React Router route error/404 contract and test client navigation as well as static-host behavior.                                                                                                                                                                                                                    |
| F-10 — Test strategy and coverage                |                P2 | Partially addressed   | Unit and Playwright suites are broader, but CI is Chromium-only and Vitest has no coverage thresholds. The reported `runtime-diagnostics.spec.ts` failure is a test synchronization race: synthetic events are dispatched before React's `useEffect` installs the global listeners. A test-only listener-readiness wait is prepared; rerun is pending. Coverage thresholds/browser matrix remain separate decisions. |
| F-11 — Documentation drift                       |                P2 | Partially addressed   | The docs index and architecture/performance guides have been updated to remove stale implementation-document references, and M4.6 acceptance text is corrected. The owner confirms these documentation changes were committed after the last ZIP capture; the resulting commit identity and latest roadmap snapshot still need to be re-captured.                                                                    |
| F-12 — Runtime contracts                         |                P3 | Partially addressed   | Theme-store `dispose()` exists and is tested. `useHeroSceneStatus()` still silently returns a no-op setter when its provider is missing; decide and enforce the provider contract.                                                                                                                                                                                                                                   |
| F-13 — Accessibility lint suppression            |                P2 | Open                  | `jsx-a11y/click-events-have-key-events` and `jsx-a11y/no-static-element-interactions` remain disabled globally. Restore rules and fix genuine interactive-element violations locally.                                                                                                                                                                                                                                |

### 3.4 Current Phase status

| Phase | Name                                        | Status        | Reason                                                                                                                                                                                                                                                                                                                                                  |
| ----- | ------------------------------------------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0     | Establish a trustworthy baseline            | `In progress` | Phase 0.1 captured. The owner confirms the documentation commit and that `npm run check` reached the Playwright stage; one E2E test fails due to an event-listener hydration/effect race. A test-only synchronization fix is prepared and awaits rerun. The post-commit Git identity/clean status and audit-line preservation ref are not yet verified. |
| 1     | Tooling single-source-of-truth cleanup      | `In progress` | Legacy root command duplicates are gone; the largest command files still mix orchestration and substantial verification logic.                                                                                                                                                                                                                          |
| 2     | Generalize content and route manifests      | `In progress` | Collection registry/discovery and summary/body split exist; route metadata generation and route-specific body modules are incomplete.                                                                                                                                                                                                                   |
| 3     | Simplify Nexus Operator lifecycle internals | `In progress` | Feature ownership, hooks, and a reducer exist; state/contract and physical-device performance acceptance remain.                                                                                                                                                                                                                                        |
| 4     | Feature-oriented UI and i18n                | `In progress` | Translation namespaces and feature folders exist; Home/Navbar composition and accessibility lint debt remain. Defer further extraction until a real UI change needs it.                                                                                                                                                                                 |
| 5     | Blog collection                             | `Deferred`    | Start only after a decision to publish a blog and agreement on editorial requirements.                                                                                                                                                                                                                                                                  |
| 6     | Digital product catalogue                   | `Deferred`    | Start only after concrete products, public metadata, commercial ownership, pricing, and fulfilment requirements are defined.                                                                                                                                                                                                                            |
| 7     | Checkout, orders, and payment               | `Deferred`    | Start only when accepting money is a real requirement. This is a security gate before the first real transaction, not a speculative scaffold.                                                                                                                                                                                                           |

---

## 4. Execution roadmap

The order below follows the architecture audit. Cross-cutting corrections F-09 and F-13 should be handled early in the baseline/corrective stage so incorrect route semantics and globally suppressed accessibility rules do not become embedded in later UI work.

## Phase 0 — Establish a trustworthy baseline (P0)

**Objective:** know exactly which code is authoritative before more refactoring. This phase closes the risk identified by F-01.

### Work items

- **0.1 Capture local Git state — captured 2 January 2027.** The uploaded checkout includes `.git`; branch, `HEAD`, upstream tracking refs, staged/unstaged changes, and untracked paths are recorded in section 3.1 and the ROADMAP-01 checkpoint entry. This is the state at ZIP capture time, not a post-upload live fetch.
- **0.2 Reconcile the snapshot — owner-reported commit completed; verification pending.** The owner confirms the documentation changes and roadmap have been committed. The resulting commit SHA, post-commit `git status --short`, and whether the old audit line has a durable preservation ref were not included in the error attachment. Do not merge the audit branch wholesale or run Git pruning.
- **0.3 Confirm toolchain and full baseline — one Playwright failure; fix prepared.** The owner ran `npm run check`. Its sequential script reached the final `test:e2e:built` stage, which reported a timeout in `tests/e2e/runtime-diagnostics.spec.ts`: expected two diagnostic console records but received zero. Reaching this stage implies the preceding configured stages in `npm run check` exited successfully. The likely cause is the test dispatching synthetic events before the React `useEffect` listeners are installed. A test-only listener-readiness synchronization patch is prepared; the owner must rerun the focused test and full gate.
- **0.4 Preserve evidence — partial.** The error attachment records the exact failing test, assertion, and timeout. The full command transcript, aggregate Vitest/Playwright totals, skipped-test reasons, coverage figures, fresh prerender route count, and performance budget summary were not attached. Capture these from the next successful `npm run check` output; bundled build/coverage artifacts remain historical evidence only.
- **0.5 Reconcile docs — owner-reported commit completed; verification pending.** The owner confirms the docs and roadmap were committed after the last inspected ZIP. Re-capture the updated branch, HEAD, clean working tree, and latest roadmap in the next source snapshot.
- **0.6 Close the baseline — pending.** Requires the focused Playwright test and full pinned `npm run check` to pass, the test fix to be committed, and the resulting checkout to have a clean working tree with its commit SHA recorded. Verify the audit-line preservation ref before any repository cleanup.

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

- Change the project detail route's missing-record path from `null` plus a locally rendered 404-like component to the appropriate React Router route error/404 response contract.
- Reuse the existing localized not-found presentation rather than duplicating UI.
- Preserve `noindex` behavior for invalid content where metadata is relevant.
- Test an invalid slug through client-side navigation and direct static-host navigation.
- Keep the existing real HTTP 404 strategy for unknown static paths; route-level semantics and host-level 404 are complementary.

**Acceptance:** invalid project slugs are represented as a real route not-found condition; valid localized detail routes are unchanged; direct HTTP unknown URLs still return 404.

### C-02 — Restore accessibility interaction lint rules (F-13)

- Re-enable `jsx-a11y/click-events-have-key-events` and `jsx-a11y/no-static-element-interactions` for application source.
- Run ESLint and fix controls with semantic elements (`button`, `a`, or appropriate form controls) and keyboard behavior.
- Use narrow, justified file/line exceptions only when a genuine non-interactive semantic pattern requires them; do not disable the rules globally again.
- Retain axe browser checks and keyboard-focused testing.

**Acceptance:** both rules are enabled globally for app code; remaining exceptions are explicit and documented; lint and relevant accessibility E2E checks pass.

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

| Checkpoint | Date                       | Scope                                                                                 | Result                                 | Evidence / limitations                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ---------- | -------------------------- | ------------------------------------------------------------------------------------- | -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| M4.1–M4.3  | December 2026–January 2027 | CSP/security headers, supply chain, content security                                  | Validated — owner-confirmed            | Current repository includes the implementations and tests; detailed acceptance status is recorded in the security documentation.                                                                                                                                                                                                                                                                                                                                                           |
| M4.4       | 1 January 2027             | Deployment header verification                                                        | Validated — owner-confirmed            | Full local quality gate and HTTPS Netlify Deploy Preview validation confirmed by the owner; execution logs are not embedded in the current ZIP.                                                                                                                                                                                                                                                                                                                                            |
| M4.5       | 1 January 2027             | Runtime diagnostics                                                                   | Validated — owner-confirmed            | Full local and browser validation confirmed by the owner; execution logs/coverage/Playwright reports are not embedded in the current ZIP.                                                                                                                                                                                                                                                                                                                                                  |
| M4.6       | 1 January 2027             | Archive and release hygiene                                                           | Validated — owner-confirmed            | Full local quality gate, generated source archive, checksum, and dirty-tree rejection validation confirmed by the owner; the latest source ZIP carries archive identifier `9b131f77c158053229e437c79e93c65f9c1e1c25`.                                                                                                                                                                                                                                                                      |
| ROADMAP-00 | 1 January 2027             | Create the audit-aligned execution plan and synchronize documentation                 | Prepared / documentation checkpoint    | Previous codebase snapshot inspected; docs and roadmap prepared. Full project quality gate was not rerun.                                                                                                                                                                                                                                                                                                                                                                                  |
| ROADMAP-01 | 2 January 2027             | Phase 0.1 — capture Git identity and reconcile the supplied working-checkout snapshot | Captured; Phase 0 remains in progress  | `portfolio(9).zip` includes `.git`. Branch `chore/security-&-app-resilience`, HEAD `9b131f77c158053229e437c79e93c65f9c1e1c25`, tracking refs 0/0, six modified docs, one untracked roadmap, no source-code diff. Audit commit `0291ea9` is not an ancestor (common base `ae167f9`); 7 commits are unique to the audit line. Owner later confirmed a docs commit; its resulting identity was not supplied.                                                                                  |
| ROADMAP-02 | 2 January 2027             | Phase 0.3 — diagnose the single Playwright failure in runtime diagnostics             | Fix prepared; owner validation pending | `runtime-diagnostics.spec.ts` dispatches synthetic `error` and `unhandledrejection` events immediately after `page.goto()`. Runtime listeners are installed in React `useEffect`, so the test can dispatch before hydration/effect completion. Prepared a test-only init-script probe and `page.waitForFunction` that waits for both listeners before dispatch. No production diagnostics behavior was changed; local full Playwright rerun is unavailable in this inspection environment. |

---

## 8. Immediate next checkpoint

**Next: Phase 0.3 — Apply the Playwright synchronization fix and rerun the failing test.**

Apply the supplied test patch, then run the focused test against the already-built static output:

```bash
npx playwright test tests/e2e/runtime-diagnostics.spec.ts
```

If it passes, rerun the full gate:

```bash
npm run check
```

The patch intentionally changes only test synchronization. It does not change production runtime diagnostics or weaken the privacy assertions. Capture the final Playwright summary (passed/failed/skipped), Vitest totals/coverage, build route count, and performance budget output. Then commit the test fix, confirm `git status --short` is clean, and provide the new commit SHA and updated source snapshot. We still need to preserve/verify the audit-line branch ref before any cleanup. Once Phase 0.6 acceptance is complete, handle C-01 (route-level 404) and C-02 (accessibility lint), then continue Phase 1 and Phase 2 in the audit's order. Phase 3 follows once the build/content foundation is stable. Phase 4 is incremental and driven by real UI changes. Phases 5–7 remain deferred until product decisions justify them.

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
