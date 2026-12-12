# Portfolio Implementation Blueprint

**Project:** wahyukmr --- Personal Portfolio Platform\
**Status:** Active implementation blueprint; rendering strategy approved 5 December 2026\
**Updated:** 11 December 2026\
**Repository reviewed:** active repository `wahyukmr/portfolio`; latest supplied source snapshot 11 December 2026 (ZIP excludes Git metadata)\
**Scope:** Portfolio platform only. The E-commerce Analytics Dashboard
and CookNify remain independently developed study cases.

---

> **Rendering decision update — 5 December 2026:** ADR-010 approves full SSG
> using React Router Framework Mode with `ssr: false`, build-time prerendering
> for canonical EN/ID content routes, a client-side root language redirect,
> and a real static HTTP 404 for unknown URLs. This decision supersedes older
> references in this blueprint to preserving runtime SSR. See the repository
> `docs/decision-log.md` for the accepted decision and implementation requirements.

## 1. Executive direction

The portfolio should be treated as a small content-driven publishing
platform, not as a collection of pages that contain project copy
directly in their React components.

The platform has three clear responsibilities:

1.  Present the personal brand and professional direction.
2.  Publish project stories and evidence in a consistent, reusable
    format.
3.  Allow the owner to update project information, case studies, and
    assets without redesigning or rewriting page components.

The two study cases will continue to evolve in their own repositories.
The portfolio consumes their publishable descriptions, screenshots,
diagrams, videos, links, and status. It does not become their
development workspace or share their runtime architecture.

**Current content implementation:** localized Markdown case-study files
with YAML frontmatter, parsed by a YAML parser, validated with a strict Zod
schema, and rendered with a constrained `marked` renderer. The former custom
frontmatter parser has been replaced. The current implementation still eagerly
loads and parses all localized Markdown in the client-side `projects` module;
profile and consider moving this work to build-time generated data as a
separate Phase 6 performance task. Keep Markdown as the source format unless
real content requirements justify another format. There will be no admin
dashboard, CMS backend, portfolio database, or authentication in the MVP.

## 2. Repository baseline

This section reflects the latest owner-provided source baseline dated
11 December 2026. The ZIP snapshot excludes `.git`, so branch, commit HEAD,
and uncommitted local changes are not inferred. Automated checks reported in
chat are labeled owner-confirmed rather than independently reproduced here.

### Current stack snapshot — 11 December 2026

- Node.js 24.22.1 and npm 11.19.1.
- React 19.3.1 and TypeScript 6.0.3.
- React Router 8.5.3 Framework Mode with Vite 8.4.1.
- Tailwind CSS 4.3.5.
- Netlify static hosting configuration.
- `i18next` and `react-i18next` for English and Indonesian.
- React Three Fiber and Three.js power one lazy procedural hero sculpture;
  Drei and GSAP remain dependencies but are not used for continuous hero
  motion.
- Project case studies use localized Markdown, YAML frontmatter, strict
  Zod metadata validation, and constrained Marked rendering. Client-side
  eager parsing remains a separate Phase 6 performance follow-up.
- TypeScript strict mode is enabled. Scripts include typecheck, native Node
  unit tests (`npm test`), ESLint, Prettier, production build, static-output
  verification, and the combined `npm run check`. The owner reports the
  latest Phase 5 quality gate passed with 20 tests.

### Current application shape

- Route configuration contains the root language redirect, locale layout,
  Home, About, Projects, Project Detail, Contact, and not-found routes.
- Canonical language routes use `/en` and `/id` prefixes.
- Published project detail routes are discovered from localized Markdown
  files and included in build-time prerendering.
- Theme preference is managed in the browser by the root-level
  ThemeProvider, with localStorage persistence and an early initialization
  script.
- `react-router.config.ts` sets `ssr: false`; the approved strategy is
  full SSG with no runtime SSR.
- Netlify static delivery has no catch-all HTTP 200 rewrite. The generated
  SPA fallback is not a public success endpoint; unknown direct URLs use
  `public/404.html` and are intended to return an actual HTTP 404. Deployed
  status behavior remains part of Phase 6 verification.

### Consequence

This is an existing application that needs targeted refactoring, not a
greenfield rewrite. Retain the current stack and useful infrastructure.
Replace incomplete page-level implementation and correct architectural
gaps in small, verifiable steps.

## 3. Product goals and non-goals

### Goals for the portfolio MVP

- Make the professional identity and direction clear to recruiters and
  companies.
- Make selected work discoverable quickly.
- Explain each project through its problem hypothesis, contribution,
  decisions, implementation, limitations, and current status.
- Support English as the default language and Indonesian as an
  alternative.
- Make project additions and updates mostly content changes, not
  page-component changes.
- Use the Editorial × Immersive art direction: editorial structure
  first, selective 3D/motion as supporting expression.
- Remain usable on mobile, keyboard, reduced-motion settings, and
  browsers/devices without WebGL.

### Non-goals for MVP

- CMS/admin dashboard.
- Portfolio user accounts or authentication.
- Portfolio database or custom backend API.
- Blog/news publishing system.
- AI assistant or chatbot.
- Rebuilding the two study cases inside the portfolio repository.
- Heavy 3D experience on every page.
- Fake metrics, testimonials, client logos, or claims of production
  use/validation that are not evidenced.

## 4. Information architecture

### Primary navigation

The approved direction is a top navigation:

- `wahyukmr` wordmark on the left.
- Home
- About
- Projects
- Contact
- EN / ID language control on the right.
- Compact, accessible mobile navigation at smaller widths.

The vertical sidebar is to be removed from the primary layout. The
existing theme control is not part of the approved navigation
specification; its retention or removal remains a visual-system
decision. Do not let it delay the core navigation refactor.

### Routes

---

Page Proposed route Purpose

---

Home `/en` and `/id` Positioning, selected
work, capabilities,
contact path

About `/en/about` and Background, approach,
`/id/about` learning direction

Projects `/en/projects` and Filterable or
`/id/projects` categorized project
index, only if
categories add value

Project detail `/en/projects/:slug` Reusable case-study
and page
`/id/projects/:slug`

Contact `/en/contact` and Clear professional
`/id/contact` contact options
-----------------------------------------------------------------------

**Locale URL decision and implementation:** canonical content pages use
explicit `/en` and `/id` route prefixes. The root `/` is a separate
prerendered language-selection route that reads `preferred_lang`, then the
browser language, and falls back to English. Do not reintroduce an optional
locale route or use a language preference as a substitute for canonical URLs.
The deployed redirects and direct-load behavior remain subject to Phase 6
HTTP verification.

Do not add filters, tags, or search to Projects until the actual number
and variety of published projects justify them. With two initial case
studies, a clear editorial listing is likely sufficient.

## 5. Page content and conversion hierarchy

### Home

Recommended section order:

1.  **Hero:** name/brand, concise professional positioning, short
    supporting statement, primary link to Projects, secondary Contact
    link.
2.  **Selected Work:** one featured study case and one supporting study
    case. Show role/contribution, technologies, status, and what the
    work demonstrates.
3.  **Capabilities:** evidence-based skills grouped by current
    capability, not a flat list of aspirational technologies.
4.  **How I Build:** concise principles such as understanding the
    problem, clarity over unnecessary complexity, evidence over
    assumptions, and learning through building.
5.  **Contact:** invite professional opportunities first, then relevant
    collaboration.

The hero should not compete with a full-screen 3D scene. The first
viewport must communicate identity and provide a path to actual work
even if WebGL never initializes.

### About

- Professional direction and current focus.
- How the owner approaches problem-solving and product work.
- Current learning trajectory, stated honestly.
- A concise personal context only where it helps explain the work.
- No inflated claims of full-stack experience, AI specialization, or
  entrepreneurial success.

### Projects

Each project listing should answer quickly:

- What is it?
- What problem or hypothesis does it address?
- What did the owner contribute?
- What is its current status?
- What evidence can the visitor inspect?

Initial project records: - E-commerce Analytics Dashboard --- featured
frontend study case / prototype using synthetic data; no real-user
validation or production backend should be implied. - CookNify ---
supporting educational project with independently chosen
design/implementation work; distinguish assignment requirements from the
owner's own contribution.

### Project detail / case study

Use one shared case-study template with optional sections. Recommended
order:

1.  Overview and current status.
2.  Context / problem hypothesis.
3.  Goals and constraints.
4.  Owner's role and contribution.
5.  Product or UX decisions.
6.  Technical approach and architecture.
7.  Selected implementation details.
8.  Challenges and trade-offs.
9.  Screenshots, diagrams, or short video.
10. Limitations and what has not been validated.
11. What was learned / next iteration.
12. Repository and live demo links, only when available and accurate.

Sections should be omitted when there is no meaningful evidence. Do not
fill every case study with generic prose just to make them look equally
long.

### Contact

- Keep a short, specific invitation for relevant web/frontend opportunities and collaboration.
- Owner decision (11 December 2026): this portfolio may be shared as a work sample in Upwork proposals, so it must not publish an email address, phone number, physical address, social-media handle, or direct messaging identifier.
- Home and Contact copy instruct people who found the portfolio through Upwork to keep all pre-contract questions and discussions in Upwork Messages. Do not add off-platform contact instructions before a contract starts.
- Do not add a contact form or another external messaging channel to the MVP without a reviewed policy and operational need.
- Review linked project sites and their public content for contact information before attaching the portfolio to an Upwork portfolio item. Project repository links are work evidence, not contact CTAs.

## 6. Content system

### Current model and recommended hardening

The current repository uses localized Markdown files with frontmatter as
the source of project metadata and case-study body. `app/lib/projects.ts`
parses the files, validates supported metadata with Zod, and renders the
body with `marked`.

Keep this model for the MVP. A separate TypeScript `project.ts` file per
project is not required while its metadata fits the frontmatter schema.
Expand the schema only when the content model requires additional fields,
such as project status, owner contribution, ordering, or cover alt text.

The current parser has a narrower grammar than full YAML. The successful
Prettier configuration change prevents the current multiline-array case
from being emitted, but formatting is not a parser. Either document and
test the supported frontmatter grammar or replace the custom parser with
a standards-compliant YAML parser. MDX is optional and requires a concrete
content-component need before adoption.

### Example directory shape

This is a proposed organization, not a requirement to move every
existing file at once:

```text
app/
  content/
    projects/
      ecommerce-analytics-dashboard/
        en.md
        id.md
      cooknify/
        en.md
        id.md
  routes/
    home/
    about/
    projects/
    project_details/
    contact/
  features/
    navigation/
    projects/
    seo/
public/
  images/
    projects/
      ecommerce-analytics-dashboard/
      cooknify/
  models/
  textures/
```

Keep content source separate from presentation components. Avoid storing
full case-study prose inside `Projects.view.tsx` or
`ProjectDetails.view.tsx`.

### Content validation

Use TypeScript types and a small runtime schema (the existing `zod`
dependency is available) at the content boundary where it adds value.
Validate required metadata such as slug, title, status, locale
documents, image alt text, and external URL format.

Build should fail for invalid required content rather than silently
rendering broken project cards. Optional fields should remain optional;
do not invent placeholder links or images.

### Project status vocabulary

Use a small, explicit set: - `study-case` --- learning or study case,
not represented as a client engagement. - `in-progress` --- actively
being developed. - `completed` --- the stated scope is complete; this
does not imply production adoption or user validation.

The status is editorial metadata, not a quality rating.

### Updating a project

A future project update should normally require: 1. Update the relevant
frontmatter and Markdown content for EN/ID. 2. Add or replace assets in
that project's folder. 3. Run content validation, typecheck, build, and
relevant tests. 4. Review the prerendered page at desktop and mobile
widths. 5. Deploy the rebuilt static output.

Adding a new project should not require a new route or a bespoke page
component.

## 7. Component and responsibility boundaries

Keep the route/container/view pattern where it is already useful, but do
not create extra layers that only forward props.

Suggested responsibilities:

- **Root/layout:** document shell, skip link, primary navigation,
  footer, locale/theme context, global metadata defaults.
- **Route modules and content pipeline:** resolve locale-specific page metadata and content during build-time prerendering; unknown project slugs must be represented by a not-found experience and a real HTTP 404 on direct static-host requests.
- **Content modules:** localized Markdown source, frontmatter parsing,
  schema validation, and rendered case-study content.
- **Feature components:** ProjectCard, ProjectGrid/List,
  CaseStudyRenderer, CaseStudySection, ProjectMeta, ProjectLinks.
- **Design primitives:** typography, buttons/links, containers,
  responsive media, focus styles.
- **3D feature:** isolated scene entry point and model assets; never
  required for primary content rendering.

Do not introduce a global state store for static project content. React
Router loaders and static imports are sufficient unless actual
interaction state requires more.

## 8. Visual and interaction direction

### Editorial foundation

- Clear typographic hierarchy and restrained line lengths for
  long-form reading.
- Consistent page grid and spacing scale.
- Strong distinction between headings, supporting copy, metadata, and
  case-study body.
- Asymmetric compositions only where they improve visual rhythm or
  explain the work.
- Project images should be large enough to inspect and should preserve
  their intended aspect ratio.

### Immersive layer

- One distinctive abstract/sculptural 3D moment in the hero is enough
  for the first release.
- Additional 3D belongs only where it explains or strengthens a
  project story.
- Avoid continuous motion as the default. Prefer deliberate motion
  with clear purpose.
- Do not hijack scroll or hide navigation/content behind animation.
- No 3D loading dependency before the primary identity and content are
  available.

### Required fallbacks

- Static hero composition when WebGL is unavailable or context
  creation fails.
- Reduced-motion mode that removes nonessential animation and stops
  continuous scene updates.
- Mobile/low-capability mode that can use a lighter asset, lower DPR,
  or static fallback.
- Meaningful loading state only when it does not block access to the
  primary text.
- Accessible text alternative for meaningful visual content;
  decorative scenes should not create noisy screen-reader output.

The current scene's `frameloop="always"`, `Preload all`,
`preserveDrawingBuffer: true`, and lack of a clearly visible
unsupported-WebGL fallback are priority audit items. Do not simply
change these values blindly; profile and test the resulting behavior
first.

## 9. Internationalization and SEO

- English is the default content language; Indonesian is the
  alternate.
- Translate editorial content naturally, not word-for-word.
- Every page and project case study must have a corresponding locale
  version before that locale is advertised as complete. If a
  translation is not ready, define a deliberate fallback policy rather
  than silently mixing languages.
- Preserve the current page identity when switching language
  (e.g. project detail stays on the equivalent project detail route).
- Set the document `lang` attribute correctly.
- Provide locale-aware title, description, canonical URL, Open Graph
  title/description/image, and social preview.
- Add `hreflang` relationships for equivalent English and Indonesian
  pages.
- Generate sitemap entries for canonical routes and published project
  pages.
- Production origin is owner-confirmed as `https://wahyukmr.netlify.app` (11 December 2026). Ensure Netlify's primary `URL` matches; never use deploy-specific preview URLs for canonical metadata.
- Remove placeholder verification metadata before production; do not invent tokens.
- Do not use `notranslate` on the bilingual document set; Google may translate result titles/snippets for cross-language searches.
- Verify prerendered HTML contains meaningful page content and locale-aware metadata for crawlers and link unfurlers.

The production domain is confirmed as `https://wahyukmr.netlify.app`. The default social preview image and any verification token remain open inputs and must not be fabricated. The public Contact page intentionally contains no direct contact details because the site is used as an Upwork work sample; pre-contract discussions must remain on Upwork. Upwork's current portfolio guidance warns that some hosting domains, including certain `.app` domains, may not be accepted for portfolio web links; test this Netlify hostname in the actual portfolio editor before relying on it. Review linked repositories and their READMEs for contact details or public profile handles.

## 10. Performance, accessibility, and browser strategy

### Performance

Measure before optimizing. Establish a baseline on representative
desktop and mobile devices.

Priorities: - Keep primary text and navigation independent from the 3D
scene. - Serve responsive, compressed images with explicit
dimensions/aspect ratio. - Use modern image formats where the deployment
pipeline and target browsers support them. - Lazy-load below-the-fold
media and noncritical 3D. - Do not lazy-load the primary hero text or
its critical image. - Avoid preloading every model; load only the scene
assets needed for the initial experience. - Remove unused
models/textures after confirming references. - Evaluate whether
`preserveDrawingBuffer` is actually required. - Use route-level/code
splitting where it reduces meaningful initial work. - Record Core Web
Vitals (LCP, INP, CLS) and JS/3D asset weight; do not claim improvements
without measurements.

### Accessibility

- Semantic landmarks and one clear primary page heading.
- Visible keyboard focus and logical focus order.
- Skip link remains functional after navigation.
- Mobile menu exposes state and supports Escape, outside click where
  appropriate, and focus return.
- All controls have accessible names.
- Color contrast and zoom/reflow remain usable.
- Reduced motion is respected by every animated model and transition,
  not only selected components.
- 3D is supplementary; no essential information exists only in the
  scene.
- Test with keyboard and at least one screen reader/browser
  combination appropriate to the target environment.

### Browser support

The repository does not currently declare a clear browser support policy
in the inspected files. Define target browsers before adopting newer CSS
or Web APIs. Use feature detection and a usable fallback for
nonessential enhancements. Do not claim universal browser compatibility
without a defined matrix and tests.

## 11. Security and reliability

The MVP is static/content-driven and does not need a portfolio backend.
Still: - Treat Markdown and frontmatter as repository-controlled content,
not visitor input. - Do not render arbitrary HTML from untrusted project
data. - Validate external URLs and use safe link behavior for new tabs.

- Keep secrets and deployment tokens out of the repository. - Review
  dependency vulnerabilities and lockfile consistency. - Validate content
  at build time and return a proper HTTP 404 for unknown URLs on the static
  host. - Avoid adding forms, server actions, or runtime server infrastructure
  without a concrete data-handling requirement.

## 12. Implementation sequence

Work in small pull requests/commits. Do not combine all visual redesign
and architecture changes in one large change.

### Phase 0 --- Baseline and cleanup audit

- Confirm branch/head and working tree in the actual local development
  environment.
- Install from the lockfile and run current typecheck/build.
- Identify existing lint/test tooling and decide the minimum reliable
  verification setup.
- Audit active routes, shared layout, locale resolver, 3D asset usage,
  and production metadata.
- Capture current screenshots and performance baseline before
  redesign.

**Exit criteria:** reproducible baseline, known failures documented, no
speculative refactor.

### Phase 1 --- Application shell and navigation

- Replace sidebar navigation with approved top navigation.
- Add brand wordmark and Home/About/Projects/Contact links.
- Implement compact mobile menu with keyboard/focus behavior.
- Keep language switcher in the primary navigation.
- Decide theme control treatment as part of the visual system.
- Preserve skip link, active route indication, and navigation
  pending/error behavior.

**Exit criteria:** all primary routes reachable by mouse, keyboard, and
touch; responsive shell verified.

### Phase 2 --- Route and locale foundation

- Add Contact route and page metadata.
- Fix Project Detail parameter handling and unknown-slug 404 behavior.
- Define canonical `/en` and `/id` routing and backward-compatible
  redirects.
- Ensure locale switch maps to the equivalent page.
- Verify prerendered route output, direct-load behavior, and language metadata.

**Exit criteria:** every route works directly when opened, refreshed,
shared, and switched between locales.

### Phase 3 --- Content system

- Complete the typed content model and metadata validation around the
  existing Markdown/frontmatter source.
- Harden the current Markdown/frontmatter parser and validate all
  published EN/ID content during build; reconsider MDX only if content
  requirements justify it.
- Build shared project listing and case-study rendering components.
- Migrate the two initial study-case records using accurate status and
  contribution claims.

**Exit criteria:** a third sample project can be added by creating
content/assets and registering metadata, without adding a bespoke page
component.

### Phase 4 --- Editorial pages and visual system

- Implement Home, About, Projects, Project Detail, Contact.
- Apply Editorial × Immersive direction consistently.
- Establish typography, spacing, color, content width, media, and
  interaction tokens.
- Use real project screenshots and diagrams only when available.
- Remove stale "Frontend Developer & 3D Enthusiast" positioning after
  replacement copy is approved.

**Exit criteria:** content hierarchy and primary conversion path are
clear at mobile and desktop widths.

### Phase 5 --- 3D and motion hardening

- Isolate the hero scene from page content.
- Add WebGL/context failure fallback.
- Implement a consistent reduced-motion policy.
- Remove unnecessary continuous rendering/preloading after
  measurement.
- Optimize model/texture formats and load priority.
- Test low-power/mobile behavior.

**Exit criteria:** portfolio remains complete and usable with WebGL
disabled, reduced motion enabled, or 3D assets failing to load.

### Phase 6 --- Release readiness

- Fix placeholder domain/verification values and configure real
  canonical metadata.
- Add sitemap/robots/canonical/hreflang/social previews.
- Verify contact links and all project links.
- Run typecheck, build, lint (if configured), unit/component tests,
  route tests, accessibility checks, and browser smoke tests.
- Review responsive behavior and keyboard navigation.
- Measure and record performance.
- Deploy preview, manually inspect it, then publish.

**Exit criteria:** no known release-blocking issues; all claims and
links accurate; deployment and rollback path understood.

## 13. Test and verification plan

---

Area Verification

---

Routing Direct load, refresh, back/forward,
unknown slug 404

Locale EN/ID page equivalence, switcher
preserves current page, correct
`lang`

Content Required metadata validation,
missing image/translation behavior

Case study Long content, figures, links, code
blocks, mobile reading width

Navigation Keyboard, focus, mobile menu state,
active route

3D WebGL unavailable, asset load
failure, reduced motion, mobile
device

SEO Unique title/description,
canonical, hreflang, OG image,
sitemap

Accessibility Automated scan plus manual
keyboard/focus/contrast review

Performance LCP, INP, CLS, image sizes, JS/3D
payload, scene behavior

Deployment Netlify production build, direct
route refresh, headers, redirects
-----------------------------------------------------------------------

Automated accessibility scans do not replace manual testing. A
successful typecheck/build does not prove browser behavior or visual
quality.

## 14. Risks and decisions still open

---

Topic Current position

---

Rendering strategy Approved 2026-12-05: full SSG,
`ssr: false`, prerendered EN/ID
routes, client-side root redirect,
static HTTP 404; see ADR-010

Content architecture Markdown + YAML + strict Zod
metadata validation + constrained
Marked renderer implemented;
client-side eager parsing remains
a Phase 6 performance follow-up

Canonical locale URLs Explicit `/en` and `/id` routes;
canonical, hreflang, sitemap, and
`og:url` generated from one origin;
deployed output still needs
verification

Theme switcher Retained root-level ThemeProvider with
light/dark/system preference; owner-
confirmed light theme and mobile menu QA

Contact method Upwork Messages for leads
originating from Upwork; no
direct personal contact details
published on the site

Production domain Confirmed by owner:
https://wahyukmr.netlify.app;
Netlify primary URL still needs
deployment verification

Upwork portfolio URL Test whether the Netlify `.app`
hostname is accepted as a portfolio
web link; some `.app` host domains
may not be supported

Social profiles No social handles are published;
review linked project sites for
possible contact details

3D hero concept Accepted Phase 5 implementation:
lazy procedural Signal Sculpture,
SVG fallback, demand rendering;
Phase 5 is closed

Browser matrix Not defined in inspected repository

Test framework Native Node test runner is used for
content/site-config unit tests;
component/E2E coverage remains a
release-readiness decision if
additional browser automation is
justified

Deployment state Netlify static hosting configured;
actual HTTP 404 behavior and current
production status remain unverified
-----------------------------------------------------------------------

## 15. Acceptance criteria for the portfolio MVP

The portfolio MVP is ready when:

1.  A recruiter can identify the owner's professional direction and find
    selected work without navigating through a 3D experience.
2.  Home, About, Projects, Project Detail, and Contact routes work in
    both supported locales.
3.  Project detail pages are generated from shared content structure,
    not bespoke page implementations.
4.  A project can be updated or added by changing
    metadata/content/assets and passing validation.
5.  Study-case status, contribution, limitations, and links are
    accurate.
6.  Top navigation works responsively and is keyboard accessible.
7.  Core content remains usable without WebGL and with reduced motion
    enabled.
8.  SEO metadata is unique, locale-aware, and free of placeholders.
9.  Typecheck/build and agreed automated/manual QA checks pass in the
    actual release environment.
10. No unverified performance, client, product-validation, or production
    claims are presented as facts.

---

## Appendix A --- Current repository references reviewed

The 28 November 2026 `portfolio-3D` file list is historical and no longer
defines the active repository. The active repository is
`wahyukmr/portfolio`. Key files in the 5 December snapshot include:

- `package.json` and `package-lock.json`
- `app/routes.ts` and `app/routes/*.tsx`
- `app/root.tsx`
- `app/components/providers/ThemeProvider.tsx`
- `app/lib/i18n.ts` and `app/lib/projects.ts`
- `app/content/projects/*/*.md`
- `react-router.config.ts`
- `vite.config.ts`
- `netlify.toml`
- `prettier.config.ts`
- `docs/architecture.md` and `docs/decision-log.md`

## Appendix B --- Working principles for subsequent implementation

- Inspect before editing; make the smallest complete change.
- Preserve the existing stack unless evidence supports a change.
- Do not add dependencies or abstraction without a concrete reason.
- Keep the two study cases independent from the portfolio runtime.
- Do not claim tests, browser QA, performance gains, or deployment
  success unless actually verified.
- Keep this blueprint, repository architecture documentation, and ADR-010 aligned when an approved decision or implementation changes.
