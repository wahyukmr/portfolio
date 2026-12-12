# Release and Browser QA Checklist

Checklist ini adalah quality gate lintas fase untuk routing, locale, theme, visual, accessibility, SEO, dan deployment. Ia tidak mendefinisikan fase produk. Urutan pekerjaan tetap mengikuti Implementation Blueprint. Jalankan browser dan deployment verification pada Deploy Preview, bukan hanya melalui `vite preview`.

## 1. Direct load and HTTP status

| URL                                       | Expected status | Expected behavior                                                                                             |
| ----------------------------------------- | --------------: | ------------------------------------------------------------------------------------------------------------- |
| `/`                                       |             200 | Static root document; redirects to the selected locale when JavaScript is enabled; EN/ID links remain usable. |
| `/en` and `/id`                           |             200 | Correct locale-specific home page.                                                                            |
| `/en/about` and `/id/about`               |             200 | Correct localized About content.                                                                              |
| `/en/projects` and `/id/projects`         |             200 | Correct localized project listing.                                                                            |
| `/en/contact` and `/id/contact`           |             200 | Correct localized contact page.                                                                               |
| Every published `/{lang}/projects/{slug}` |             200 | Correct project content in both locales.                                                                      |
| `/not-a-real-page`                        |             404 | Static custom 404 page, not the SPA fallback.                                                                 |
| `/en/projects/not-a-real-project`         |             404 | Static HTTP 404 on direct request.                                                                            |
| `/id/projects/not-a-real-project`         |             404 | Static HTTP 404 on direct request.                                                                            |
| `/__spa-fallback.html`                    |             404 | Generated fallback must not be a public success endpoint.                                                     |

For every known page, test direct open, refresh, internal link navigation, browser back, and browser forward.

## 2. Locale behavior

- Clear `preferred_lang`; visit `/` with an Indonesian browser language and verify redirect to `/id`.
- Set `preferred_lang=en`; visit `/` with an Indonesian browser language and verify `/en` takes precedence.
- Set `preferred_lang=id`; visit `/` and verify `/id`.
- Confirm the redirect is loaded from the prerendered route's JavaScript bundle: stored preference wins, then browser language, then English.
- Disable JavaScript and visit `/`; verify both manual language links work.
- Navigate to an unknown first path segment such as `/fr`; verify it does not silently redirect to `/en`.
- Use the language switch on each content route; verify the destination route exists and content is translated.

## 3. Theme behavior

Owner confirmation, 2026-12-07: light theme is already working as expected. Do not repeat this check unless a later change touches theme tokens/provider behavior or a regression is reported.

- Test stored `light`, `dark`, and `system` preferences on known routes and the static 404 page when a theme-related change is introduced.
- Change the OS color scheme while `system` is active.
- Open two tabs, change theme in one, and verify the other tab remains consistent after the store receives the storage update.
- Reload each page and watch for a visible theme flash.

## 4. Responsive and accessibility behavior

Owner confirmation, 2026-12-07: the mobile navigation open state works as expected. Do not repeat the open-state check unless a later Navbar change or regression requires it. Keyboard order and focus visibility remain separate checks.

Check at minimum 360 px, 390 px, 768 px, 1024 px, and 1440 px viewport widths, plus 200% browser zoom.

- No unintended horizontal overflow.
- Navigation can be used by keyboard; focus remains visible.
- Skip-to-content link is reachable and moves focus to the main content.
- Heading hierarchy and link names are understandable without visual context.
- Color contrast remains readable in both themes.
- Reduced-motion preference disables nonessential movement.
- Static 404 controls remain keyboard accessible and language-labelled.

## 5. Motion, 3D, and performance

The current Phase 5 candidate renders one procedural R3F sculpture in the Home hero. Verify that the Canvas chunk is deferred until the visual approaches the viewport on desktop fine-pointer devices; mobile/coarse-pointer and reduced-motion environments must retain the static SVG. Test WebGL initialization failure, `webglcontextlost`, network requests, and CPU/GPU behavior on a lower-powered device. Do not infer these behaviors from dependency presence or source assertions alone.

## 6. SEO and deployment artifacts

- Confirm canonical URL uses the Netlify primary site origin (`URL`).
- Confirm each EN/ID page has canonical and reciprocal `hreflang` URLs, including `x-default`.
- Confirm `sitemap.xml` includes only canonical content pages, both locale variants, no `/`, no `/404`, and no invented `lastmod` values.
- Confirm `robots.txt` points to the same site's `sitemap.xml`.
- Confirm every rendered page has exactly one robots directive: public EN/ID pages use `index, follow`; root, 404, invalid locale, and unknown project pages use `noindex, nofollow`.
- Confirm HTTP status for known and unknown URLs using `curl -I` against the Deploy Preview.
- Check page titles, descriptions, Open Graph metadata, and share previews for both locales.

## Evidence log

Record the tested Deploy Preview URL, browser/device, date, test result, and any issue. Do not mark a checklist item complete without an actual observation. The owner confirmed on 2026-12-08 that Phase 4 browser review met expectations; see `phase-4-manual-qa.md`. The current Phase 5 3D candidate still requires its own quality gate and browser/device checks. Netlify Deploy Preview HTTP behavior, production-domain SEO, and release performance checks remain under Blueprint Phase 6.
