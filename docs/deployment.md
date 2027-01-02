# Deployment

The portfolio is deployed as a static site on Netlify. React Router prerenders the known routes at build time; Netlify serves the generated files and does not run a portfolio application server for each request.

## Toolchain

The repository pins Node.js `24.22.1` in `.nvmrc` and `.node-version`, and npm `11.19.1` in `package.json` through `packageManager`. `engines` and npm 11's `devEngines` declare the supported local runtime/package-manager versions; `scripts/commands/verify-toolchain.mjs` additionally verifies that the version declarations across these files remain in sync. Netlify's `[build.environment]` in `netlify.toml` also specifies these versions.

For a local environment, use:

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

## Netlify build configuration

The checked-in `netlify.toml` declares:

| Setting             | Value           |
| ------------------- | --------------- |
| Build command       | `npm run build` |
| Publish directory   | `build/client`  |
| Node.js             | `24.22.1`       |
| npm                 | `11.19.1`       |
| Development command | `npm run dev`   |

`npm run build` runs the project content generator, `react-router build`, `scripts/commands/generate-security-headers.mjs`, then the strict performance-budget, hero-model, and static-output verifiers. The security-header generator scans every public prerendered HTML document after React Router has finished writing the static output, hashes that document's inline executable scripts and style elements, and writes a route-specific `build/client/_headers` file. Each public HTML route therefore receives only the hash sources required by its own document. The final `/*` catch-all uses the 404 document's CSP for unknown paths; the internal `__spa-fallback.html` is not a public route and redirects to `/404.html` with status 404. This file is in the Netlify publish directory, so the deployed CSP is derived from the exact HTML that is being published. npm's `devEngines` enforces the declared runtime on npm commands; `npm run verify:toolchain` provides an additional explicit consistency check in CI and during the full quality gate. The build requires development dependencies because the content generator uses YAML, Zod, and Marked before Vite creates the browser bundles. A content or route change is not reflected on the hosted site until a new build is deployed.

## Canonical origin

The configured production origin is `https://wahyukmr.netlify.app`, defined as `PRODUCTION_SITE_URL` in `app/lib/site-config.ts`.

- On Netlify, the built-in `URL` environment variable must normalize to the configured production origin. A mismatch fails the build.
- Local builds use the configured production origin by default.
- `VITE_SITE_URL` is an optional local override for deliberately testing a different origin. It must be an HTTPS origin (loopback HTTP is permitted by the normalizer), without a path, query, hash, or credentials.
- `DEPLOY_URL` and `DEPLOY_PRIME_URL` are not canonical origins. A hash-specific Deploy Preview URL must not appear in canonical metadata or the sitemap.

If the production domain changes, update `PRODUCTION_SITE_URL`, the static-output verifier, the deployment verifier expectations, and this document in one reviewed change. Do not make the Netlify dashboard URL and source constant disagree.

## Static output and HTTP 404 behavior

The build prerenders the root language entry, the EN/ID Home, About, and Projects pages, and both locale versions of every discovered project detail page. It writes `sitemap.xml` and `robots.txt` into `build/client`.

The root `/` page performs a client-side locale redirect and is marked noindex. The public content pages use localized canonical and alternate language links. Unknown direct URLs must return a genuine HTTP 404, not the generated application fallback with status 200.

The Netlify configuration routes `/__spa-fallback.html` to `/404.html` with status 404. There is intentionally no catch-all rewrite for `/*` with status 200. Keep that distinction when changing redirects or the React Router output.

## Headers and caching

The checked-in `netlify.toml` retains cache rules:

- `/assets/*`: `public, max-age=31536000, immutable` for fingerprinted build assets;
- `/social/*`: `public, max-age=31536000, immutable` for versioned Open Graph/Twitter preview cards;
- `/fonts/*`: `public, max-age=0, must-revalidate` because filenames are stable;
- `/robots.txt` and `/sitemap.xml`: revalidation so new deployment metadata is not held as a long-lived cached response.

The build generates `build/client/_headers` with the security headers. It writes an exact rule for every prerendered HTML route and all of that file's public aliases, including the specific `/404.html` rule, before the global `/*` catch-all. Netlify uses the first matching rule and a specific rule does not inherit headers from the catch-all, so every exact rule repeats the complete baseline. The direct `/404.html` rule additionally sets `Cache-Control: no-cache` and `X-Robots-Tag: noindex, nofollow`. Unknown paths use the catch-all policy and return the same 404 document with a robots meta tag of `noindex, nofollow`:

- `X-Content-Type-Options: nosniff`;
- `Referrer-Policy: strict-origin-when-cross-origin`;
- `X-Frame-Options: DENY`;
- a Permissions Policy disabling camera, microphone, and geolocation;
- `Strict-Transport-Security: max-age=31536000` for the current host, without `includeSubDomains` or `preload`;
- a hash-based Content Security Policy generated from the built HTML.

Each document's CSP uses `default-src 'self'`, same-origin asset allowlists, SHA-256 hashes for only that document's inline executable script blocks, and `script-src-attr 'none'`. `script-src` also includes the narrowly scoped `wasm-unsafe-eval` permission required by the Meshopt WebAssembly decoder for the compressed Nexus Operator model; this does not enable JavaScript `eval()`. The policy does not allow `unsafe-inline` or general `unsafe-eval` for scripts. Inline `<style>` blocks are hashed separately. The `/*` catch-all uses the 404 document's policy rather than a union of all page hashes, so adding blog articles does not enlarge a global script allowlist. `style-src-attr 'unsafe-inline'` is intentionally retained as a narrow exception because the current React reveal styles and persistent WebGL anchor update runtime style attributes. The 404 page stylesheet is externalized to `public/404.css` so it does not need a broad inline-style exception.

Do not hand-edit `build/client/_headers`; it is a generated artifact. If the app adds an external script, image, font, API, analytics provider, iframe, or worker, update the CSP only after verifying the exact resource requirement and add a regression test. Keep the source list as narrow as the feature permits. The local static preview reads this same generated file and applies the matching route-specific policy, so Playwright tests exercise the production-equivalent CSP. The generated baseline also includes host-only HSTS with a one-year max-age; live HTTPS and HTTP-to-HTTPS behavior must be checked by the deployment verifier before release.

## Verify a Deploy Preview

After Netlify has deployed a preview, run the verifier against its origin (no route path):

```bash
npm run verify:deployment -- --url https://deploy-preview-123--your-site.netlify.app
```

Loopback HTTP is accepted when you already have a local HTTP server running (for example, a separately started Netlify Dev process):

```bash
npm run verify:deployment -- --url http://localhost:8888
```

The verifier does not launch or install Netlify CLI; it only checks the origin supplied to `--url`. The repository's `npm run preview` serves the generated static output for browser tests, while Netlify-specific redirect and header behavior must be checked against Netlify Dev or an actual Deploy Preview.

The script checks HTTP responses and HTML content types for published routes; canonical links and locale alternates; localized metadata; social card paths, alt text, dimensions, MIME declarations and matching Open Graph/Twitter URLs; delivery and immutable caching for every referenced social asset; homepage Person/WebSite JSON-LD; robots directives; sitemap/robots status and route membership; the configured Google verification tag; static 404 availability and real HTTP 404 responses for the fallback and an unknown URL; the complete baseline security-header set (including HSTS) on every requested page, 404, metadata file, font, and fingerprinted asset; font revalidation; fingerprinted asset caching; and compression metadata for the hero chunk when the response exposes it. For HTTPS origins, it also checks the platform-level HTTP-to-HTTPS redirect without following it and verifies that the redirect preserves the same host, path, and query. Loopback HTTP runs skip that platform redirect check.

The verifier returns a non-zero exit code when it finds failures. It distinguishes the deployment URL used for requests from the production origin expected in canonical metadata. When a HEAD response does not expose a content-encoding header, compression may need to be confirmed with a GET request in browser DevTools. The HSTS header is only effective when received over HTTPS; a local loopback preview can confirm generated header wiring, not browser enforcement.

## M4.4 — Deployment Header Verification

**Status: validated (1 January 2027).** The repository owner confirmed that the complete M4.4 validation was performed against the current source: the pinned local toolchain and full `npm run check` quality gate passed, and the deployment verifier was run against an HTTPS Netlify Deploy Preview to verify the deployed security headers and HTTP-to-HTTPS redirect. This acceptance supersedes the earlier pending-validation note.

The source archive does not include the terminal/CI logs or the Deploy Preview URL, so this record intentionally does not state test counts, pass totals, or a deployment hostname. Retain those outputs with the release evidence when a reproducible audit trail is required.

## Recorded Deploy Preview result

A Deploy Preview verification recorded on 12 December 2026 reported **303 passed, 0 warnings, and 0 failures**. It covered the published EN/ID routes, metadata, robots/sitemap, 404 behavior, configured headers/cache rules, font and hero asset delivery, and Brotli compression.

The same record reports that `npm run check` was run on Node.js `24.22.1` / npm `11.19.1`: 27 tests passed, typecheck/ESLint/Prettier passed, the client and server build steps completed, 13 routes were prerendered, and static-output verification passed. These values remain a historical pre-M4.4 result; they are not the M4.4 test totals. M4.4's current acceptance status is recorded above and is based on the repository owner's confirmation of the complete validation.

These dated results are preserved from the source documentation. They were not reproduced during this documentation change. The recorded follow-up checks were:

- run a smoke check against the production origin after publishing the approved build;
- complete Google Search Console property verification and inspect indexing status;
- review linked external project destinations and their public content;
- provide a real social preview image only when a suitable project screenshot is available.

A passing Deploy Preview verifier does not prove that Google has indexed the site, that external linked sites meet every platform requirement, or that the production origin serves the same deployment.

## M4.6 — Archive and release hygiene

**Status: validated (1 January 2027, owner-confirmed).** The repository owner confirmed completion of the full M4.6 acceptance procedure, including the pinned-toolchain quality gate and validation of source archive generation from the local Git checkout, archive contents, SHA-256 sidecar, and dirty-working-tree rejection. This supersedes the earlier pending note.

The source archive workflow is defined in [Source Archives and Releases](./source-archive.md). Create release source ZIPs from a clean committed Git tree with `npm run archive:source`; do not manually compress the working directory. The archive includes a SHA-256 sidecar and uses `.gitattributes` `export-ignore` rules to omit local state, dependencies, generated output, and test artifacts.

The current uploaded source archive does not include `.git` or the original terminal transcript. Its archive identifier is recorded in [Project roadmap and engineering checkpoints](./project-roadmap.md); branch and live working-tree status must be captured from the actual local checkout. The acceptance status is owner-confirmed rather than an independently reproduced command transcript in this documentation update.
