# Testing and Quality

The repository uses a small automated quality gate plus targeted manual browser review. These checks cover source consistency, content validation, and static output. They do not amount to comprehensive component or end-to-end browser coverage.

## Complete quality gate

Run the full local sequence with the pinned Node.js and npm versions:

```bash
npm run check
```

The `check` script runs:

1. `scripts/verify-toolchain.mjs` — verifies Node.js, npm, `.nvmrc`, `.node-version`, `engines.node`, and `packageManager` are consistent.
2. `npm run typecheck` — runs React Router type generation and TypeScript (`tsc`).
3. `npm test` — runs the checked-in Node.js test suite.
4. `npm run lint` — runs ESLint.
5. `npm run format:check` — checks formatting with Prettier.
6. `npm run build` — verifies the toolchain again, builds the client/server artifacts through React Router, then runs static-output verification.

Individual commands are useful for isolating a failure:

```bash
npm run typecheck
npm test
npm run lint
npm run format:check
npm run build
```

## Automated test coverage

The current `npm test` command uses Node's built-in test runner with TypeScript stripping and executes:

```text
 tests/project-content.test.mjs
 tests/html-attributes.test.mjs
```

The checked-in files currently define 27 test cases. Their coverage includes:

- YAML block-array parsing and frontmatter defaults;
- duplicate YAML key and unknown-field rejection;
- invalid project status and unsafe/malformed metadata URLs;
- raw HTML escaping and unsafe Markdown link/image handling;
- locale support and initial language resolution;
- site-origin normalization and Netlify primary-URL mismatch handling;
- required metadata and matching localized project records;
- cover alt-text and `coverKind` requirements;
- HTML tag attribute extraction when React serializes attributes in different orders.

These are unit tests for the content boundary and supporting helpers. They do not test every route in a real browser, the mobile menu with assistive technology, the visual appearance of every page, or every interactive state in the separate study-case applications.

## Static-output verification

`scripts/verify-static-output.mjs` runs after the production build. It inspects the generated `build/client` directory and checks that:

- the root document and expected static routes exist;
- every discovered project has both EN and ID content files and corresponding detail pages;
- canonical pages have the expected robots directive and do not opt out of translated search results;
- the root redirect document is not indexed and includes the language choices;
- the root redirect bundle contains the stored-language and browser-language checks;
- the static `404.html` is noindex and includes the expected preference bootstrap behavior;
- the Netlify configuration has no catch-all HTTP 200 rewrite and routes the generated SPA fallback to a 404;
- configured security and cache rules are present;
- sitemap entries, canonical links, and locale alternates use the expected origin and routes;
- the configured Google verification tag is present exactly once in the root document head.

This is a source/build artifact check. It does not make an HTTP request to Netlify and cannot prove the deployed server's response status or headers.

## Continuous integration

`.github/workflows/ci.yml` runs on pushes to `main` and `dev`, pull requests targeting those branches, and manual dispatch. The workflow checks out the repository, uses the Node version file, pins npm to `11.19.1`, runs `npm ci`, and executes `npm run check`.

The local Husky pre-commit hook and `lint-staged` apply ESLint/Prettier to staged files of the configured types. This is a fast local guard; the full CI quality gate remains the broader check.

## Recorded manual QA evidence

A manual browser review recorded on 8 December 2026 reported the following results:

| Check                                           | Recorded status | Evidence qualification                                    |
| ----------------------------------------------- | --------------- | --------------------------------------------------------- |
| Keyboard navigation and skip link in EN and ID  | Pass            | Reported manual check.                                    |
| Reduced-motion behavior                         | Pass            | Reported manual check.                                    |
| Home reading flow on desktop and mobile         | Pass            | Reported manual check.                                    |
| Both project detail pages on desktop and mobile | Pass            | Reported manual check.                                    |
| 200% zoom and narrow reflow                     | Pass            | Reported manual check.                                    |
| Light theme                                     | Pass            | Earlier reported check; not repeated in the final review. |
| Mobile navigation open state                    | Pass            | Earlier reported check; not repeated in the final review. |

The original record did not include browser/version information, viewport captures, or a test recording. The source record does not include browser/version information, viewport captures, or a test recording. These results are reported observations, not independently reproduced browser tests or formal WCAG conformance evidence.

## Deployment verification is separate

After a Deploy Preview is available, use the HTTP-level verifier described in [Deployment](./deployment.md). It checks hosted route responses, metadata, sitemap/robots, headers, and real HTTP 404 behavior. A passing local build cannot substitute for that remote check.

## Interpreting a pass

A passing `npm run check` means the configured automated source and build checks passed in the environment where the command ran. It does not, by itself, establish:

- production deployment success;
- search engine crawling or indexing;
- complete WCAG conformance;
- support for every browser/device;
- real-user validation of the study cases;
- a performance budget on physical low-powered devices.

Keep those claims tied to the evidence that actually exists.
