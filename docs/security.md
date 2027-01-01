# Security

This document describes the security controls applied to the static portfolio. It is a source-maintenance guide, not a penetration-test report or a claim that the site is immune to vulnerabilities.

## Current trust boundary

The published application is a static SSG-first site. There is no portfolio API, authentication/session system, database, checkout, payment processing, webhook endpoint, or user-upload flow in the current application. The browser receives pre-rendered HTML, same-origin JavaScript/CSS/assets, and public project content. Any future commerce feature must introduce a separately reviewed trusted backend boundary; payment secrets, authoritative payment status, webhook verification, idempotency, and product entitlements must never be implemented as client-side trust decisions.

## Build-generated route-specific Content Security Policy

`npm run build` runs `scripts/commands/generate-security-headers.mjs` immediately after `react-router build` and before `verify:build`. The generator:

1. Recursively enumerates regular `.html` files in `build/client`, excluding `__spa-fallback.html`. The internal fallback is redirected to the real `/404.html` response and is not a public document entry point.
2. Computes SHA-256 hashes over the exact UTF-8 contents of each document's inline executable script blocks. External scripts are covered by `'self'`; JSON data blocks such as JSON-LD are not treated as executable scripts.
3. Computes inline style-element hashes separately. Style attributes are not hashable here because React and the persistent hero anchor update their values at runtime.
4. Builds and validates one Content Security Policy for each public HTML document. Each route's `script-src` and `style-src-elem` hashes are limited to the exact document served at that route.
5. Maps `index.html` files to their public aliases (`/`, `/index.html`, `/en`, `/en/`, and so on) and writes a deterministic `build/client/_headers` file.
6. Emits all exact route rules before a final `/*` catch-all. The catch-all uses the 404 document's policy for unknown paths. The direct `/404.html` rule repeats the complete security baseline and adds `Cache-Control: no-cache` plus `X-Robots-Tag: noindex, nofollow`. Unknown URLs match the catch-all rule but receive the same 404 document body, which contains a `noindex, nofollow` robots meta tag.

Netlify reads `_headers` from the publish directory. It applies the first matching header rule, so specific paths must precede the catch-all; a specific rule must repeat the headers it needs rather than relying on inheritance. See the [Netlify custom headers documentation](https://docs.netlify.com/manage/routing/headers/) for the publish-directory and rule behavior.

Each document policy includes:

- `default-src 'self'`;
- `base-uri 'self'`, `object-src 'none'`, `frame-ancestors 'none'`, and `form-action 'self'`;
- `script-src 'self' 'wasm-unsafe-eval'` plus that document's generated SHA-256 hashes, with `script-src-attr 'none'`. The WebAssembly keyword is required by Three.js `MeshoptDecoder` because the local Nexus Operator GLB requires `EXT_meshopt_compression`; it permits WebAssembly compilation only and does not enable JavaScript `eval()`;
- `style-src 'self'` and `style-src-elem 'self'` plus that document's generated style hashes;
- `style-src-attr 'unsafe-inline'` for the existing runtime style attributes only;
- same-origin `connect-src`, `manifest-src`, and `worker-src`; `font-src` additionally allows `data:` because the production CSS bundle inlines one Fontsource WOFF2 subset, while `img-src` has a local `blob:` allowance for image resources used by browser-side model loading;
- `frame-src 'none'`.

The catch-all rule uses only the 404 document's CSP. It is not a union of every page's hashes. This keeps unknown-route behavior valid without growing the catch-all policy as additional blog or project pages are published. Exact page routes receive their own policy and hash set.

The policy must not add `unsafe-inline` or `unsafe-eval` to script execution. Keep `wasm-unsafe-eval` limited to `script-src`; it is the narrow permission required by the Meshopt WebAssembly decoder, not a substitute for general JavaScript evaluation. Do not paste or manually maintain generated hash lists in `netlify.toml`; any content or build change can alter the exact inline script bytes. Regenerate hashes from the actual HTML after every production build.

## Inline style exception

`style-src-attr 'unsafe-inline'` is deliberate and isolated. `useHeroSceneAnchor` writes measured host geometry to style attributes, while reveal components and other React views use runtime inline styles. Do not broaden this into `style-src 'unsafe-inline'` or weaken `script-src` to work around a style violation. When a new style-attribute use is added, confirm it is required and keep it covered by the browser CSP regression test.

The custom 404 page loads `/404.css` rather than embedding a `<style>` block. If an inline style block is introduced elsewhere, the generator hashes it for `style-src-elem`; the static-output verifier checks that each document's generated style-hash set exactly matches that document's built HTML. The verifier also rejects prerendered image or external-script URLs outside the current same-origin CSP policy.

## Local preview and tests

`npm run preview` reads the generated `build/client/_headers` file and applies the matching exact-route CSP to HTML responses. It uses the final `/*` policy only as a fallback for unknown routes and serves the actual 404 document with its 404 policy. It fails closed when the generated file, fallback rule, or 404 rule is missing. The reserved `/_headers` file is not served as a public resource, and `/__spa-fallback.html` is mirrored as a real 404 response rather than exposing the internal fallback document.

The security tests are split across:

- `tests/security-policy.test.ts`: hash collection, per-document CSP construction/validation, route alias mapping, Netlify header parsing, and the exact host-only HSTS policy;
- `tests/e2e/security-headers.spec.ts`: required headers (including HSTS on HTML, metadata, and font responses) and browser `securitypolicyviolation` events across localized routes, root chooser, and unknown 404 route; View Transition tests load their test-only CSS through a same-origin intercepted stylesheet so the production inline-style policy remains intact;
- `scripts/commands/verify-static-output.mjs`: exact route coverage, exact hash coverage per document, CSP semantics, HSTS presence on every generated route policy, and a 4 KiB per-policy header budget;
- `scripts/commands/verify-deployment.mjs`: actual deployed header semantics on every requested resource, HTTP-to-HTTPS redirect behavior, and verification that each returned HTML response's CSP authorizes that response's own inline script/style hashes.

The normal `npm run check` quality gate runs unit tests, build verification, and Playwright E2E tests. A separate `npm run verify:deployment -- --url <origin>` must be run against a real Netlify Deploy Preview or production origin because local preview cannot prove Netlify edge behavior.

## Updating resource permissions

When a new dependency or feature requires a resource, first identify its exact origin and resource type. Prefer same-origin self-hosted assets. Update the narrowest matching directive (`img-src`, `font-src`, `connect-src`, `worker-src`, `media-src`, or another specific directive) rather than adding a broad wildcard or changing `default-src`. Add a test demonstrating why the permission is required. Never add `*`, `unsafe-eval`, or `unsafe-inline` to `script-src` as a workaround. Preserve `wasm-unsafe-eval` only while the compressed hero model requires the Meshopt WebAssembly decoder, and do not place it in another directive.

Third-party analytics, embedded video, remote fonts, external image hosts, and payment providers are not currently allowed by the policy. The shared Markdown URL policy (`app/lib/content/url-policy.ts`) keeps outbound links limited to HTTP(S), `mailto:`, and `tel:` URLs without credentials or ambiguous backslash/control-character forms. Project metadata URLs are stricter: they must be absolute HTTP(S) URLs.

Markdown images are more restrictive than links. They must be root-relative paths to same-origin raster assets (`.avif`, `.gif`, `.jpeg`, `.jpg`, `.png`, or `.webp`). External HTTP(S) image hosts, protocol-relative URLs, `data:`/`blob:` sources, relative paths, query strings, fragments, path traversal, encoded path separators, and SVG/HTML documents are rejected during Markdown rendering, so an invalid content image fails generation instead of silently producing a broken or policy-blocked request. The static-output verifier independently checks that every prerendered `<img>` is a permitted root-relative raster URL and resolves to a regular file inside `build/client`; symlink targets outside the published directory are rejected. Store explanatory images in `public/project-visuals/` and reference them with a root-relative path. A future feature that genuinely needs remote images must undergo a separate privacy/security review and a narrow-origin CSP update; do not weaken the shared content policy as a shortcut.

## HTTP Strict Transport Security

The generated `build/client/_headers` file includes this host-only policy on every exact prerendered HTML rule and the final `/*` catch-all:

```http
Strict-Transport-Security: max-age=31536000
```

The one-year policy is deliberately limited to the current hostname. It does not include `includeSubDomains` or `preload`: the portfolio does not control every possible subdomain of its hosting domain, and preload is a separate, difficult-to-reverse commitment. Netlify provides managed HTTPS certificates for its generated site URL; the deployment verifier checks that the HTTPS response carries the expected HSTS policy and that an HTTP request is redirected to the same HTTPS host with its path and query preserved. See the [Netlify HTTPS documentation](https://docs.netlify.com/manage/domains/secure-domains-with-https/https-ssl/) and [MDN's HSTS reference](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Strict-Transport-Security).

Browsers only store an HSTS policy when it is received over a secure transport. The local static preview runs over loopback HTTP, so its response-header assertion checks generated configuration wiring but does not prove browser HSTS enforcement. Actual enforcement and the HTTP-to-HTTPS redirect must be checked against a real HTTPS Deploy Preview or production origin.

HSTS is persistent browser state. Removing the response header does not immediately clear a policy already stored by a browser. If a rollback ever needs to remove the policy before its max-age expires, serve `Strict-Transport-Security: max-age=0` over HTTPS in a separately reviewed rollback change, then remove that temporary override after clients have received it.

## Dependency and GitHub Actions supply-chain controls

The repository uses a locked npm dependency graph and a restricted GitHub Actions workflow:

- `package-lock.json` is the installation source of truth. `npm ci` must be used in CI and clean local validation; it must not rewrite the lockfile.
- `.npmrc` sets `min-release-age=3` to delay newly published package versions during dependency-resolution updates. This cooldown is for resolution operations such as `npm install` and `npm update`; `npm ci` installs the committed lockfile verbatim and does not re-resolve or re-check package publication age. Treat the committed lockfile as a reviewed artifact, not as something the cooldown validates at install time.
- Ordinary installable lockfile entries must resolve from `https://registry.npmjs.org/` and carry a SHA-512 integrity value. Nested `inBundle` entries are exempt because their bytes are covered by the enclosing package tarball's integrity value. The `supply-chain-policy` unit tests enforce this distinction and check that the lockfile root dependency declarations match `package.json`.
- `npm run security:audit` runs `npm audit --audit-level=high`. It is part of `npm run check`, so high and critical advisories fail the normal quality gate. npm still prints lower-severity findings; they must be reviewed rather than ignored. The audit reports known advisories and does not update `package.json` or `package-lock.json`. Never use `npm audit fix --force` as an automatic CI remediation.
- External GitHub Actions in `.github/workflows/ci.yml` are pinned to full 40-character commit SHAs. A same-line release comment (for example, `# v7.0.1`) keeps the pin readable and allows Dependabot to identify the associated release. Do not replace these references with mutable major tags or branches.
- Checkout uses `persist-credentials: false` because the CI workflow does not push commits, create tags, or otherwise need repository credentials after fetching source.
- Workflow and job token permissions remain explicitly limited to `contents: read`. Add permissions only when a reviewed workflow requirement demands them, and scope any write permission to the narrowest job.
- `.github/dependabot.yml` checks npm and GitHub Actions weekly against `dev`. Repository-level Dependabot alerts and Dependabot security updates must also be enabled in GitHub settings; version-update configuration alone does not enable vulnerability alerting or security-update pull requests.

When Dependabot opens an update, review the release notes, full action commit SHA, lockfile diff, and CI result before merging. Major dependency changes are not automatically safe merely because Dependabot generated the pull request. For npm updates, regenerate the lockfile with the pinned Node/npm toolchain and inspect the resulting dependency graph. Keep dependency updates separate from unrelated feature changes.

### Reviewed dependency remediations

The current build optimizes raster assets (`png`, `jpeg`, `jpg`, `gif`, `tiff`, `webp`, and `avif`) with Sharp. SVG files remain checked-in, reviewed same-origin assets and are served as authored; the build deliberately does not run SVGO. This avoids pulling SVGO 4.1's older `css-select` 6 / `css-what` 7 / `domutils` 3 dependency chain, for which the available patched versions require a compatible upstream major update. The repository has only a small set of SVG assets, so retaining their source form is a lower-risk trade-off than forcing incompatible parser majors into SVGO.

Two scoped npm overrides keep transitive build tooling on patched releases without upgrading the parent packages across major versions:

- `@tailwindcss/typography` receives `postcss-selector-parser` `^6.1.6`, because the published typography package pins `6.0.10` exactly.
- `@typescript-eslint/typescript-estree` receives `minimatch` `^11.0.25`; that release line requires the patched `@isaacs/nonrecursive-glob-match` `^1.1.13`.

The `supply-chain-policy` tests assert both the overrides and the resolved lockfile versions. Revisit the SVG optimization decision when SVGO publishes a release that adopts the patched selector/DOM dependency line. Do not replace this with `npm audit fix --force` or broad global overrides.

## Source archive boundary

Release source archives are generated from a clean committed Git tree with `git archive`, not by zipping the
working directory. Git `export-ignore` rules omit local Netlify metadata, dependency and build directories,
test/coverage output, local environment files, logs, and diagnostic caches. The archive generator writes outside
the repository and emits a SHA-256 sidecar; see [Source archives and releases](./source-archive.md).
