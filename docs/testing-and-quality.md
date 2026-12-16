# Testing and Quality

The repository uses unit and integration tests for content logic, Playwright tests for critical browser journeys, static-output verification, and targeted manual browser review. The automated suite protects representative behavior; it is not an exhaustive visual regression suite or formal WCAG conformance certification.

## Complete quality gate

Run the full local sequence with the pinned Node.js and npm versions:

```bash
npm run check
```

The `check` script runs:

1. `scripts/verify-toolchain.mjs` — verifies Node.js, npm, `.nvmrc`, `.node-version`, `engines.node`, and `packageManager` are consistent.
2. `npm run typecheck` — generates the project-content module, runs React Router type generation, and checks TypeScript (`tsc`).
3. `npm test` — runs the checked-in Node.js test suite.
4. `npm run lint` — runs ESLint.
5. `npm run format:check` — checks formatting with Prettier.
6. `npm run build` — verifies the toolchain, generates validated project data/HTML, builds the client/server artifacts through React Router, then runs static-output verification.
7. `playwright test` through `npm run test:e2e:built` — serves the built static output locally and runs Chromium browser tests for critical route, language, theme, navigation, and HTTP 404 behavior.

Individual commands are useful for isolating a failure:

```bash
npm run typecheck
npm test
npm run test:e2e
npm run lint
npm run format:check
npm run build
```

## Automated test coverage

`npm test` uses Node's built-in test runner (`node --test tests/*.test.mjs`) and currently defines 42 unit/integration test cases across:

- `tests/project-content.test.mjs` — YAML parsing, Zod validation, Markdown escaping, URL safety, locale/site configuration, and content contract checks;
- `tests/html-attributes.test.mjs` — resilient extraction of HTML tag attributes;
- `tests/project-content-generator.test.mjs` — generated localized records, Vite cover imports, unchanged-output behavior, missing/invalid locale files, cover-path safety, development watcher filtering/debouncing, browser reloads, and preservation of the last valid module after invalid edits.

`npm run test:e2e` creates a production build and runs Playwright against the generated static output. `npm run test:e2e:built` runs the browser suite without rebuilding and is used by the full quality gate after `npm run build`. The current Chromium suite contains seven journeys covering the EN/ID project listing and detail routes, locale switching, theme persistence, mobile navigation and focus restoration, stored-language root selection, and an actual HTTP 404 for an unknown path.

Playwright's browser binary is installed locally with `npx playwright install chromium`. CI installs Chromium and its Linux system dependencies with `npx playwright install --with-deps chromium` before running `npm run check`. Browser tests are intentionally focused on key integration flows; they do not replace manual visual review across real devices or test every component state.

The content watcher itself is integration-tested against a fake Vite watcher/server so debounce, successful regeneration, cover-asset reloads, and failure preservation can be checked without starting a browser for every content edit.

## Static-output verification

`scripts/verify-static-output.mjs` runs after the production build. It inspects the generated `build/client` directory and checks that:

- the root document and expected static routes exist;
- every discovered project has both EN and ID content files and corresponding detail pages;
- canonical pages have the expected robots directive and do not opt out of translated search results;
- the root redirect document is not indexed and includes the language choices;
- the root redirect bundle contains the stored-language and browser-language checks;
- client JavaScript bundles do not contain the project YAML parser, Zod validation path, or Marked renderer markers;
- the oversized embedded-raster SVG favicon remains absent and the configured PNG favicon exists;
- the static `404.html` is noindex and includes the expected preference bootstrap behavior;
- the Netlify configuration has no catch-all HTTP 200 rewrite and routes the generated SPA fallback to a 404;
- configured security and cache rules are present;
- sitemap entries, canonical links, and locale alternates use the expected origin and routes;
- the configured Google verification tag is present exactly once in the root document head.

This is a source/build artifact check. It does not make an HTTP request to Netlify and cannot prove the deployed server's response status or headers.

## Continuous integration

`.github/workflows/ci.yml` runs on pushes to `main` and `dev`, pull requests targeting those branches, and manual dispatch. The workflow checks out the repository, uses the Node version file, pins npm to `11.19.1`, runs `npm ci`, and executes `npm run check`.

The local Husky pre-commit hook and `lint-staged` apply ESLint/Prettier to staged files of the configured types. CI also installs Chromium before running the full gate so the Playwright suite can exercise the built static site. This is a fast local guard plus a broader CI check, not a guarantee that every visual or assistive-technology issue has been found.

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

The original record did not include browser/version information, viewport captures, or a test recording. These results are reported observations, not independently reproduced browser tests or formal WCAG conformance evidence.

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
