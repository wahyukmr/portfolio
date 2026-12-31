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

- `tests/security-policy.test.ts`: hash collection, per-document CSP construction/validation, route alias mapping, and Netlify header parsing;
- `tests/e2e/security-headers.spec.ts`: required headers and browser `securitypolicyviolation` events across localized routes, root chooser, and unknown 404 route; View Transition tests load their test-only CSS through a same-origin intercepted stylesheet so the production inline-style policy remains intact;
- `scripts/commands/verify-static-output.mjs`: exact route coverage, exact hash coverage per document, CSP semantics, and a 4 KiB per-policy header budget;
- `scripts/commands/verify-deployment.mjs`: actual deployed header semantics and verification that each returned HTML response's CSP authorizes that response's own inline script/style hashes.

The normal `npm run check` quality gate runs unit tests, build verification, and Playwright E2E tests. A separate `npm run verify:deployment -- --url <origin>` must be run against a real Netlify Deploy Preview or production origin because local preview cannot prove Netlify edge behavior.

## Updating resource permissions

When a new dependency or feature requires a resource, first identify its exact origin and resource type. Prefer same-origin self-hosted assets. Update the narrowest matching directive (`img-src`, `font-src`, `connect-src`, `worker-src`, `media-src`, or another specific directive) rather than adding a broad wildcard or changing `default-src`. Add a test demonstrating why the permission is required. Never add `*`, `unsafe-eval`, or `unsafe-inline` to `script-src` as a workaround. Preserve `wasm-unsafe-eval` only while the compressed hero model requires the Meshopt WebAssembly decoder, and do not place it in another directive.

Third-party analytics, embedded video, remote fonts, external image hosts, and payment providers are not currently allowed by the policy. Authored Markdown images must use same-origin project or public assets; the static-output verifier rejects cross-origin prerendered `<img>` sources even though the generic Markdown URL renderer also accepts HTTPS URLs. A future feature that needs them must undergo a separate privacy/security review and narrow-origin CSP update.

## Deferred hardening

HSTS is not emitted by the current M4.1 change. It belongs to the deployment-header verification step and should only be enabled after confirming the actual production hostname is consistently HTTPS. Do not add `includeSubDomains` or `preload` without validating every affected subdomain and the domain's preload requirements.
