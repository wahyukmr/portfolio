# Project Content Authoring

Project case studies are stored as localized Markdown files with YAML frontmatter. The page components provide the presentation; the content files provide the project-specific metadata and narrative.

## Directory and locale rules

Each published project has one directory under `app/content/projects/`:

```text
app/content/projects/
  project-slug/
    en.md
    id.md
    cover.webp       # optional; keep project media beside its content
```

Use a lowercase kebab-case directory name, for example `ecommerce-analytics-dashboard`. The slug becomes the final segment of the project detail URL. Do not use a different slug for the Indonesian translation.

Every project directory must contain both `en.md` and `id.md`. `scripts/content/collection-registry.mjs` declares the Projects source and localized route templates. The shared discovery helper reads the directories and fails the build if a required locale file is missing. A new project does not require a new route component or a registration entry in a separate list.

## Frontmatter schema

The Projects feature schema in `app/features/projects/content/project-content.ts` accepts these fields:

| Field          | Required    | Type and behavior                                                                |
| -------------- | ----------- | -------------------------------------------------------------------------------- |
| `title`        | Yes         | Non-empty string displayed as the project title.                                 |
| `summary`      | Yes         | Non-empty summary used in project cards and metadata.                            |
| `status`       | Yes         | One of `study-case`, `in-progress`, or `completed`.                              |
| `role`         | Yes         | Non-empty description of the owner's role.                                       |
| `contribution` | Yes         | Non-empty statement of the owner's contribution.                                 |
| `featured`     | No          | Boolean; defaults to `false`. Used for project ordering and Home selection.      |
| `tags`         | No          | Array of non-empty strings; defaults to an empty array.                          |
| `cover`        | No          | Relative path to an image asset inside the same project folder.                  |
| `coverAlt`     | Conditional | Required when `cover` is set; descriptive alternative text.                      |
| `coverKind`    | Conditional | Required when `cover` is set; one of `screenshot`, `illustration`, or `diagram`. |
| `demoUrl`      | No          | Absolute URL using HTTP or HTTPS.                                                |
| `repoUrl`      | No          | Absolute URL using HTTP or HTTPS.                                                |

The schema is strict. Unknown fields are rejected rather than silently ignored. YAML parsing also rejects duplicate keys. A malformed frontmatter block or a schema violation stops the content parser and therefore the build.

### Example

```yaml
---
title: "Example Project"
summary: "A concise description of the project and what it demonstrates."
featured: false
status: study-case
role: "Independent frontend implementation"
contribution: "Describe the work completed by the project owner."
tags: [React, TypeScript]
repoUrl: "https://github.com/example/project"
---

## Context

Explain the project context and the problem or hypothesis it explores.

## My Contribution

Separate the owner's work from project-wide features.
```

Do not copy placeholder values into a published project. Replace them with accurate project-specific content.

## Cover images

If a project uses a cover image, all three fields are required:

```yaml
cover: "./cover.webp"
coverAlt: "A descriptive explanation of the image content."
coverKind: screenshot
```

`coverKind` must identify the nature of the asset:

- `screenshot` — a real capture of the application;
- `illustration` — conceptual or illustrative artwork;
- `diagram` — a diagram explaining a system or flow.

Do not label an illustration as a screenshot. The distinction appears in project presentation and also affects whether the cover is eligible for social-image metadata.

The build-time generator accepts PNG, JPG, JPEG, WebP, and AVIF files inside project folders. The cover path must be relative, must not traverse outside the project folder, and must resolve to a regular file within that project directory. Absolute paths, backslashes, `.`/`..` path segments, unsupported extensions, missing files, and symlink targets outside the project directory are rejected. When a cover is set but cannot be resolved, content generation fails.

`coverAlt` should explain the image's useful content rather than repeat the project title. Decorative details that add no information can be omitted from the description.

## Markdown body

The body is rendered with the shared Marked renderer in GitHub-Flavored Markdown mode by the pre-build generator. The current renderer deliberately does not support active raw HTML: HTML in the source is escaped and displayed as text. The generated HTML is stored in `app/generated/project-bodies.ts`, separate from the metadata-only `app/generated/projects.ts` index. Home and Projects listing modules consume only the summary read model; the project detail route resolves the combined summary/body record through its build-time React Router loader and the explicit `~/features/projects/detail` entry point. The generated summary omits the source-only `cover` path and exposes only a resolved `coverUrl`. The browser does not parse the Markdown source.

Links in the Markdown body are retained only when their URL uses an accepted protocol (`http`, `https`, `mailto`, or `tel`). URLs containing credentials, control characters, backslashes, or protocol-relative forms are rejected. Relative links such as `../about` and root-relative links such as `/en/projects` remain available.

Markdown images have a stricter rule: use only root-relative paths to same-origin raster assets with `.avif`, `.gif`, `.jpeg`, `.jpg`, `.png`, or `.webp` extensions. For example, `![Architecture flow](/project-visuals/architecture-flow.webp)` is valid. Do not use remote HTTP(S) image hosts, protocol-relative URLs, `data:` or `blob:` URLs, relative filesystem paths, query strings, fragments, traversal segments, encoded separators, or SVG/HTML documents. Invalid image sources fail content generation with the source Markdown path in the error. The production static-output verifier repeats the check and also confirms that each referenced asset exists as a regular file inside `build/client`, rather than trusting the Markdown renderer alone.

Metadata fields `demoUrl` and `repoUrl` are stricter than Markdown links: they accept only absolute HTTP/HTTPS URLs without embedded credentials, control characters, or backslashes. Keep remote links for project websites and repositories; host images locally under `public/project-visuals/` so visitors do not contact an external image host or disclose their IP/referrer while reading a case study.

Use ordinary Markdown headings, paragraphs, lists, links, images, and code blocks. Do not depend on custom React components, JSX, embedded scripts, or arbitrary HTML in project content.

## Writing a credible case study

A useful case study distinguishes:

- the broader project scope from the owner's contribution;
- implemented behavior from planned work;
- a prototype or study case from a commissioned client product;
- synthetic/sample data from real user or merchant data;
- a qualitative observation from a measured result.

A practical section order is overview, context, scope, role/contribution, technical approach, selected decisions, trade-offs, evidence, and limitations. Omit sections that have no evidence. Do not invent metrics, user feedback, clients, production usage, or performance gains to make the narrative sound complete.

The `status` field is editorial metadata, not a quality rating. `completed` means the stated scope is complete; it does not imply that the result has been adopted in production or validated with users.

## Featured ordering

`getProjectsByLang()` sorts featured entries before supporting entries and then sorts by title. `getSelectedProjects()` chooses the first featured entry and the first non-featured entry for the Home page. Keep the featured flag consistent between `en.md` and `id.md` so the two locales present the same project hierarchy.

## Add or update a project

1. Create or update the project's `en.md` and `id.md` files together.
2. Keep the slug identical across both locales. The current locale switcher, canonical/hreflang builder, and sitemap all preserve the same path suffix between EN and ID; translated slugs are not supported in this content contract.
3. Add media inside the same project directory and set `cover`, `coverAlt`, and `coverKind` together when using a cover.
4. Check every outbound demo/repository URL and ensure the content describes its current destination.
5. Keep `npm run dev` running. The Vite content watcher detects Markdown, project-folder, and supported cover-asset changes, waits briefly for an editor to finish writing, regenerates the module, and reloads the browser. If a file is temporarily invalid while you edit it, the terminal reports the validation error and the previous valid content remains active until the source is corrected.
6. Run `npm run content:generate` when you want to validate and regenerate the content explicitly. Run `npm test` for unit/integration coverage and `npm run check` for the full quality gate, including built-site browser tests.
7. Inspect the project detail routes in both languages, including cover media and long-form reading layout.
8. Build and deploy the static output; local watcher updates do not publish content. Content changes become public only after a successful build and deployment.

The compiler recreates both generated modules (`app/generated/projects.ts` and `app/generated/project-bodies.ts`). Both paths are ignored by Git. Do not hand-edit or commit either generated file. The summary module is the dependency for cards and list pages; the detail-body module belongs only to case-study detail rendering.

For a new project directory, no hand-edited slug list or route change is needed. The Projects compiler validates the locale files and emits project data; React Router expands the registered detail-route template for the discovered slug. This is specific to adding an item to the existing Projects collection. A new collection such as Blog needs its own feature schema/compiler and page routes, then a descriptor in `scripts/content/collection-registry.mjs`. Do not commit `app/generated/projects.ts`; it is recreated by the scripts.

## Explanatory project visuals

Use project-local `cover.webp` assets for project cards and the main case-study cover. For diagrams that support a specific section in the Markdown body, place optimized assets under `public/project-visuals/` and reference them with a root-relative path. Do not embed remote image-host URLs: the production Content Security Policy permits same-origin images only (plus runtime `blob:` images used by the 3D loader), and the static-output verifier rejects cross-origin `<img>` sources. For example:

```markdown
![Architecture flow from event generation through storage to analytical projections.](/project-visuals/example-flow.webp)

_This is an explanatory diagram, not a screenshot of the running product._
```

The current E-commerce Analytics Dashboard and CookNify visual assets are diagrams. Their artwork deliberately avoids presenting invented business results, ratings, customer names, or measured performance as real project evidence. Keep that distinction in future additions. Use descriptive alt text that explains the useful information in the diagram; the caption should state when an asset is illustrative rather than a product capture.
