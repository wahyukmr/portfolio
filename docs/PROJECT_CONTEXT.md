# Project Context — Source of Truth and Current Execution State

**Status:** Active working context\
**Updated:** 2026-12-12\
**Project:** `wahyukmr` — Personal Portfolio Platform\
**Canonical implementation plan:** [PORTFOLIO_IMPLEMENTATION_BLUEPRINT_UPDATED.md](./PORTFOLIO_IMPLEMENTATION_BLUEPRINT_UPDATED.md)

Dokumen ini adalah handoff/context anchor untuk menjaga kesinambungan pekerjaan antar-chat dan antar-sesi. Dokumen ini tidak menggantikan blueprint. Blueprint tetap menjadi sumber utama untuk tujuan produk, scope, arah desain, dan urutan fase implementasi.

## 1. Authority and document precedence

Gunakan urutan berikut ketika membaca atau memperbarui dokumentasi:

1. **Product and implementation direction:** [PORTFOLIO_IMPLEMENTATION_BLUEPRINT_UPDATED.md](./PORTFOLIO_IMPLEMENTATION_BLUEPRINT_UPDATED.md). Ini adalah sumber otoritatif untuk tujuan, non-goals, information architecture, kebutuhan halaman, content system, visual direction, quality expectations, dan urutan Phase 0–6.
2. **Approved technical decisions:** [decision-log.md](./decision-log.md). ADR yang berstatus Accepted mengikat keputusan teknis spesifik. ADR yang lebih baru boleh menggantikan bagian teknis blueprint hanya pada ruang lingkup keputusan yang dinyatakan jelas. Jangan memperluas dampak ADR ke keputusan produk/desain yang tidak dibahas.
3. **Current implementation facts:** [current-baseline.md](./current-baseline.md) dan [architecture.md](./architecture.md). Keduanya mendeskripsikan apa yang benar-benar ada di source saat ini; keduanya tidak berwenang mengubah product direction atau urutan fase blueprint.
4. **Current execution state:** dokumen ini. Gunakan status fase dan next milestone di sini sebagai ringkasan navigasi. Jika source berubah atau hasil QA baru tersedia, perbarui status dengan bukti.
5. **Verification procedures:** [qa-checklist.md](./qa-checklist.md). Ini adalah prosedur pengujian lintas fase, bukan roadmap produk dan bukan penentu fase.
6. **Repository operations:** [maintenance-checklist.md](./maintenance-checklist.md). Ini hanya mengelola toolchain, Git, CI, dependency, dan konfigurasi hosting. Dokumen ini tidak mendefinisikan fase implementasi portfolio.

`docs/roadmap.md` adalah dokumen lama yang dinonaktifkan sebagai roadmap produk. Jangan menggunakan nomor fase atau urutan di dalam dokumen lama tersebut untuk menentukan tahap pengembangan. Lihat [catatan pengalihan](./roadmap.md).

### Aturan konflik

- Blueprint mengatur _apa yang dibangun dan urutannya_.
- ADR mengatur keputusan teknis yang telah disetujui.
- Source code menunjukkan implementasi aktual, bukan otomatis keputusan yang benar.
- Baseline dan hasil test menunjukkan apa yang diverifikasi, bukan bahwa seluruh blueprint sudah selesai.
- Jika implementasi atau dokumen repository menyimpang dari blueprint/ADR, catat sebagai gap. Jangan mengubah blueprint atau urutan fase diam-diam agar tampak sesuai dengan source.

## 2. Project identity and product constraints

Portfolio ini adalah platform publik berbasis konten untuk menyampaikan identitas profesional, selected work, dan bukti proses/engineering. Arah visual yang disepakati adalah **Editorial × Immersive**: struktur editorial dan konten menjadi prioritas; 3D dan motion menjadi lapisan pendukung yang selektif.

### Goals

- Membuat arah profesional jelas untuk recruiter dan perusahaan.
- Membuat proyek terpilih mudah ditemukan.
- Menjelaskan problem/hypothesis, kontribusi, keputusan, implementasi, keterbatasan, dan status proyek secara jujur.
- Menyediakan English sebagai default dan Indonesian sebagai alternatif.
- Memungkinkan update proyek terutama melalui konten dan asset, bukan bespoke page component.
- Tetap usable di mobile, keyboard, reduced motion, dan device/browser tanpa WebGL.

### Non-goals MVP

Tidak ada CMS/admin, akun/authentication, database/backend portfolio, blog, AI chatbot, duplikasi aplikasi studi kasus ke repository portfolio, heavy 3D di semua halaman, atau klaim metrik/testimonial/client/production yang tidak memiliki bukti.

### Information architecture and canonical routes

- Home: `/en`, `/id`
- About: `/en/about`, `/id/about`
- Projects: `/en/projects`, `/id/projects`
- Project detail: `/en/projects/:slug`, `/id/projects/:slug`
- Contact: `/en/contact`, `/id/contact`
- Root `/` adalah dokumen statis untuk memilih locale, bukan canonical content page.
- Unknown URLs harus menerima HTTP 404 sebenarnya dari static host.

### Project positioning that must remain true

- **E-commerce Analytics Dashboard:** featured frontend study case/prototype berbasis synthetic data. Jangan mengklaim backend production, merchant data nyata, atau validasi pengguna.
- **CookNify:** supporting educational project. Pisahkan persyaratan tugas pembelajaran dari kontribusi mandiri. Jangan memposisikannya sebagai featured utama di Home.

Jika frontmatter atau UI saat ini bertentangan dengan ketentuan tersebut, perlakukan sebagai gap yang harus dikoreksi. Pada baseline Phase 4 yang telah lulus quality gate, E-commerce Analytics Dashboard adalah satu-satunya proyek featured dan CookNify berstatus supporting pada kedua locale.

## 3. Approved technical baseline

### Stack and environment

- Node.js `24.22.1`; npm `11.19.1`.
- React `19.3.x`; TypeScript `6.0.x` strict.
- React Router `8.5.x` Framework Mode; Vite `8.4.x`.
- Tailwind CSS `4.3.x`.
- i18next/react-i18next.
- YAML + Zod strict schema + Marked constrained renderer untuk localized Markdown content.
- Netlify static hosting.
- GSAP, Three.js, React Three Fiber, dan Drei tersedia sebagai dependency untuk immersive work; dependency dan file model bukan bukti scene sudah diintegrasikan.

Ikuti `package-lock.json` untuk resolusi persis. Jangan upgrade major dependency atau mengubah stack hanya karena ada versi lebih baru; periksa kompatibilitas penuh dan buat ADR jika dampaknya signifikan.

### Approved decisions

- **ADR-001:** pertahankan `main` dan `dev`.
- **ADR-002:** Node.js 24.22.1; package manager npm.
- **ADR-003:** React Router 8 dan Vite 8.
- **ADR-004/005/006/007/008:** npm + lockfile, ESLint/Prettier terpisah, Husky/lint-staged, CI untuk PR, Netlify production dan optional staging.
- **ADR-009:** theme preference `light | dark | system` disimpan di localStorage dan dikelola oleh root-level ThemeProvider; sinkron ke `.dark` pada `<html>`.
- **ADR-010:** React Router Framework Mode dengan `ssr: false`, full build-time prerender untuk seluruh route EN/ID yang dikenal, root language redirect client-side, dan static HTTP 404. Tidak ada wildcard SPA rewrite 200.
- **ADR-011:** frontmatter diparse oleh YAML, metadata divalidasi Zod strict, Marked menggunakan renderer dengan raw HTML sebagai teks dan pembatasan protokol link/image.
- **ADR-012, refined by ADR-014:** canonical origin production adalah `https://wahyukmr.netlify.app`; Netlify `URL` wajib sama dengan origin tersebut. Local builds default ke origin production atau memakai `VITE_SITE_URL` untuk pengujian lokal yang disengaja. Jangan memakai URL deploy/preview sebagai canonical.
- **ADR-014:** portfolio yang digunakan sebagai work sample Upwork tidak mempublikasikan detail kontak pribadi; pre-contract contact diarahkan ke Upwork Messages. `googlebot=notranslate` dihapus; metadata OG/Twitter text dan baseline security/cache headers disiapkan; social image ditunda sampai screenshot proyek yang autentik tersedia.

Jangan mengusulkan ulang keputusan yang sudah Accepted tanpa bukti bahwa kebutuhan berubah. Perubahan membutuhkan ADR baru atau revisi ADR yang jelas.

## 4. Blueprint implementation sequence — authoritative phases

Urutan berikut berasal dari Section 12 blueprint. Nomor dan nama fase ini harus dipertahankan.

| Blueprint phase | Nama fase resmi                   | Fokus dan exit criteria                                                                                                                                                              |
| --------------- | --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 0               | Baseline and cleanup audit        | Source/repository baseline dapat direproduksi; failure dan batasan diketahui; hindari refactor spekulatif.                                                                           |
| 1               | Application shell and navigation  | Top navigation, mobile menu, locale/theme treatment, skip link, active state; semua route utama usable via mouse, keyboard, touch dan responsive.                                    |
| 2               | Route and locale foundation       | Contact route, project detail/404, canonical `/en` dan `/id`, locale switch mempertahankan halaman setara, direct load/refresh/prerender tervalidasi.                                |
| 3               | Content system                    | Markdown/frontmatter terstruktur dan tervalidasi; shared project listing/case-study; project baru dapat ditambahkan lewat konten/assets tanpa bespoke page component.                |
| 4               | Editorial pages and visual system | Home, About, Projects, Project Detail, Contact lengkap; Editorial × Immersive konsisten; hierarchy dan conversion path jelas di desktop/mobile.                                      |
| 5               | 3D and motion hardening           | Hero scene terisolasi; WebGL fallback; reduced-motion policy; render/preload/model/texture optimized berdasarkan pengukuran; mobile/low-power diuji.                                 |
| 6               | Release readiness                 | Domain/SEO/contact/project links final; sitemap/robots/canonical/hreflang/social previews; browser/accessibility/performance checks; Deploy Preview manual review; publish/rollback. |

**Penting:** Phase 5 di blueprint berarti _3D and motion hardening_, bukan application QA. Phase 6 berarti _release readiness_. Pemeriksaan repository/toolchain tidak boleh diberi nomor fase blueprint tersendiri.

## 5. Current baseline and evidence as of 2026-12-12

### Baseline identity

- Owner-accepted Phase 4 source baseline: `PORTFOLIO_TERKINI_2026-12-07_PHASE4_ACCESSIBILITY_CONTENT_CANDIDATE.zip`.
- The owner confirmed that `npm run check` passes on this baseline, and on 2026-12-08 confirmed that the remaining Phase 4 browser review meets expectations. See `phase-4-manual-qa.md`.
- The owner separately confirms light theme and the open mobile-navigation state. Do not repeat those checks unless a regression appears.
- Toolchain: Node.js `24.22.1`, npm `11.19.1`.
- ZIP archives exclude `.git`; branch, HEAD, and uncommitted local changes are unknown. Do not invent repository metadata.

### Blueprint phase status

| Phase                                 | Status                                                                      | Evidence and remaining work                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ------------------------------------- | --------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0 — Baseline and cleanup audit        | **Mostly complete**                                                         | Source baseline and reproducible quality scripts exist. Local Git metadata and measured performance baseline are not present in archives.                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| 1 — Application shell and navigation  | **Complete for current MVP scope**                                          | Top navigation, locale control, theme control, mobile menu, Escape behavior, and skip link are implemented. Light theme and open mobile menu are owner-confirmed; Phase 4 browser review also confirmed keyboard behavior.                                                                                                                                                                                                                                                                                                                                                                   |
| 2 — Route and locale foundation       | **Implemented; Deploy Preview verified**                                    | Full SSG, canonical EN/ID paths, root locale selection, static 404, and no catch-all HTTP 200 are implemented. Owner-run Deploy Preview verification confirms valid routes return 200 and invalid/fallback routes return 404. A separate production-origin smoke check remains.                                                                                                                                                                                                                                                                                                              |
| 3 — Content system                    | **Core implementation complete for the two published projects**             | YAML, strict Zod validation, constrained Markdown rendering, bilingual project documents, required editorial metadata, and content tests are implemented. A third-project end-to-end addition test remains a possible future proof, not a release blocker for the current two-project scope.                                                                                                                                                                                                                                                                                                 |
| 4 — Editorial pages and visual system | **Complete — owner-confirmed 2026-12-08**                                   | Home/About positioning, Selected Work, evidence-based capabilities, How I Build, Contact, project cards/details, bilingual study-case content, cover provenance, and the responsive editorial hierarchy are implemented. The owner confirmed `npm run check` passes and the final browser review meets expectations. See `phase-4-manual-qa.md`.                                                                                                                                                                                                                                             |
| 5 — 3D and motion hardening           | **Complete — owner-confirmed 2026-12-10**                                   | CDN Brotli transfer observed (~230 kB for a 920 kB resource); idle traces at CPU 4×/6× show no recurring application scripting on Main; mobile fallback is static with no Canvas. No renderer refactor is justified. See `phase-5-performance-review.md` for limitations.                                                                                                                                                                                                                                                                                                                    |
| 6 — Release readiness                 | **Active — Milestones 1–2 implemented; Deploy Preview verification passed** | Owner-run `npm run check` passed (27 tests), and the actual Deploy Preview verifier returned 303 passed, 0 warnings, 0 failures. Canonical/hreflang, 13 route responses, sitemap/robots, 404 behavior, Upwork-aware copy, security/cache headers, and Brotli delivery passed. Production-origin smoke test, Search Console property ownership/indexing (the owner-provided tag is implemented in source but the previous preview predates it), exact Upwork URL acceptance, social image, linked-site contact review, and final release/rollback remain. See `phase-6-release-readiness.md`. |

### Phase 4 closure

The owner confirmed that the Phase 4 browser checks meet expectations. This closes Phase 4's exit criterion: the core pages communicate professional identity, selected work, capabilities, and a clear contact path; project role/status/evidence are explicit; content hierarchy and the main conversion path work at desktop and mobile sizes; essential content remains independent of WebGL. The browser evidence is owner-confirmed; no browser/version recording was supplied, so it is not described as independently reproduced.

## 6. Phase 5 closure and current milestone — Blueprint Phase 6

**Phase 5 — 3D and Motion Hardening is closed. Current work is Phase 6 — Release Readiness.** The current static, lazy-loaded Signal Sculpture remains unchanged. The owner confirmed quality gate and fallback behavior; on 2026-12-10 the owner supplied a Brotli transfer observation, idle traces at CPU 4×/6×, CPU 4× initialization trace, and mobile fallback console result. Performance evidence and its limitations are recorded in `phase-5-performance-review.md`.

### Phase 5 implementation reference

1. `app/components/three/HeroVisual.tsx` owns eligibility, viewport entry, lazy loading, error boundary, and the persistent SVG fallback. The R3F scene is not imported into the Home route's initial module graph.
2. `app/components/three/HeroSceneCanvas.tsx` contains a small procedural sculpture made from Three.js geometry; it does not fetch GLB/FBX files or external textures.
3. WebGL is attempted only at `(min-width: 64rem)`, with a fine pointer and `prefers-reduced-motion: no-preference`. Smaller/coarse-pointer layouts, reduced-motion users, and browsers without IntersectionObserver keep the static SVG.
4. The Canvas uses `frameloop="demand"`, DPR capped at `1.25`, `powerPreference="low-power"`, no shadows, and `preserveDrawingBuffer: false`. The scene has no `useFrame`, animation loop, Drei preload, or GSAP timeline.
5. Canvas creation errors and `webglcontextlost` switch back to the static SVG. The fallback remains visible until the scene reports that its renderer is ready.
6. Twenty-four unreferenced legacy model/texture/video files (8.47 MiB total) were moved from `public/` to `archive/legacy-3d-assets/`. They remain in source control for provenance but are no longer copied into the public deployment output.

ADR-013 is Accepted and Phase 5 is closed. The measured CDN payload and idle observations do not justify a renderer refactor. The separate CPU 4× startup trace exposed Markdown parsing work in the `projects` chunk; see `phase-6-release-readiness.md` for the Phase 6 follow-up. Do not add continuous animation simply to justify the existing GSAP dependency.

### Phase 5 closure evidence

- **Owner-confirmed:** full `npm run check` on Node.js `24.22.1` / npm `11.19.1`; 20 unit tests; typecheck; ESLint; Prettier; client/server production build; 13 prerendered routes; static-output verification.
- **Owner-confirmed:** desktop scene, lazy loading/fallback, mobile/coarse-pointer, reduced motion, WebGL unavailable, and context-loss behavior.
- **Measured on Deploy Preview:** `Content-Encoding: br`; approximately 230 kB transferred for a 920 kB resource. The 1.09 s request duration belonged to local `netlify-cli serve` without compression and is not a CDN timing result.
- **Idle traces:** CPU 4× (~17 s) and CPU 6× (~18 s) show minimal application `Evaluate Script` time after profiling overhead; no recurring Main-thread script pattern. GPU activity cannot be attributed to Canvas because similar activity appeared in SVG path recordings.
- **Mobile emulation:** 393 × 852, coarse pointer, `state: static`, `canvas: false`.
- **Limitations:** exact scene-ready time, repeated median runs, physical lower-powered Android, and isolated GPU attribution were not recorded. These are carried as non-blocking Phase 6 observations.
- **Separate Phase 6 performance finding:** the CPU 4× initialization trace shows `getRegex`, `blockTokens`, and `list` functions in the `projects` chunk. Source inspection confirms eager Markdown/YAML/Zod/Marked processing at module initialization. Evaluate a build-time generated content artifact in a separate scoped change.

Do not add animation, increase DPR, add models, change `chunkSizeWarningLimit`, or configure manual chunk splitting without new evidence.

**Phase 5 exit criterion:** accepted. The portfolio remains usable with mobile/coarse-pointer, reduced-motion, and WebGL failure paths; the scene is isolated, conditionally loaded, demand-rendered, and served with Brotli compression on the Deploy Preview. No numeric performance budget or physical-device guarantee is claimed.

## 7. Current Phase 6 milestone — Release Readiness

Start with source/metadata audit, not publication. `phase-6-release-readiness.md` records current facts and open inputs. Do not fabricate a production domain, email address, social link, or verification token. The owner supplied the exact Google Search Console HTML meta tag on 2026-12-12; it has been added to the shared root document head and is covered by static/deployment assertions. The first technical performance follow-up is to investigate why `projects.ts` eagerly parses and renders every localized Markdown file in the client bundle. Treat this as a separate optimization, with build-time generation as the candidate direction, and compare client bundle/CPU traces before and after.

Phase 6 source milestones 1 and 2 are implemented. The owner confirmed `npm run check` passes on Node.js `24.22.1` / npm `11.19.1` with 27 tests, and the owner-run live Deploy Preview verifier passed **303 checks, 0 warnings, 0 failures** on 2026-12-12. The tested preview was `https://6b1cdee27ddda3b8930f128b--wahyukmr.netlify.app`; its canonical origin correctly remained `https://wahyukmr.netlify.app`. Valid EN/ID pages returned 200; unknown routes and the SPA fallback returned 404; canonical/hreflang, localized metadata, robots/sitemap, Upwork-aware Home/Contact, security/cache headers, and Brotli delivery passed. This is real Deploy Preview evidence, not a production-origin smoke test. Both project repositories are public and not archived; the CookNify demo resolves to its expected page title. E-commerce Analytics Dashboard deliberately has no public demo URL. The CookNify README contains an author link to the owner's GitHub profile, which should be reviewed as a possible external-contact surface before linking that repository from an Upwork portfolio item. The exact `.app` URL still needs to be tested in the Upwork portfolio editor. Search Console property ownership/indexing (the owner-provided meta tag is now implemented in source but not yet verified against the deployed production origin), real social image, production-origin verification, and rollback approval remain open.

## 8. Phase 6 — owner-run Deploy Preview evidence (2026-12-12)

- Deploy Preview: `https://6b1cdee27ddda3b8930f128b--wahyukmr.netlify.app`.
- Canonical production origin expected and verified in HTML: `https://wahyukmr.netlify.app`.
- Owner-run `npm run check`: toolchain verified (Node.js `24.22.1`, npm `11.19.1`); 27/27 tests passed; typecheck, ESLint, Prettier, client/server build, 13-route prerender, and static-output verification passed.
- Owner-run `npm run verify:deployment`: **303 passed, 0 warnings, 0 failures**.
- Verified behavior includes HTTP 200 for root and all published EN/ID pages; one production canonical per indexable page; `en`, `id`, and `x-default` alternates; localized title/description/OG/Twitter metadata; no `notranslate` opt-out; Upwork-aware Home/Contact; valid robots/sitemap; 404 for `404`/unknown and `/__spa-fallback.html`; security/cache headers; stable font revalidation; immutable hero-chunk cache; and Brotli compression.
- External project-link audit: both GitHub repositories are public and not archived; CookNify demo responds with title `CookNify | Discover Restaurants`; E-commerce Analytics Dashboard intentionally has no demo URL. CookNify README includes the owner's GitHub profile link under author attribution; review before attaching the repository to Upwork.
- Not yet proven: production-origin response after a production deploy, Netlify dashboard setting beyond the behavior represented by this preview, Search Console ownership/indexing (the owner-supplied tag was added to source after this preview run), Upwork acceptance of the exact `netlify.app` hostname, functional deep review of the external demos, social preview rendering, and final publish/rollback approval.

See `phase-6-deployment-verification.md`, `phase-6-external-link-audit.md`, and `phase-6-search-console.md`.

## 9. Working protocol for every subsequent task

1. Start from this context document and the canonical blueprint; do not start from `docs/roadmap.md`.
2. Inspect the current uploaded source / repository files before editing. The user's latest local upload and subsequent accepted patches supersede older archives.
3. State which blueprint phase and acceptance criteria the task serves.
4. Distinguish facts, assumptions, recommendations, and approved decisions. Ask at most one blocking question; otherwise state a temporary assumption.
5. Preserve uncommitted work. Never use destructive Git operations or overwrite the user's local repository.
6. Make small, scoped patches. Explain changed files, data flow/responsibilities, risks, and exact verification.
7. Report verification as **Dijalankan**, **Ditinjau**, and **Belum diverifikasi**. The user's test output may be recorded as owner-reported; do not claim independent execution.
8. Update this context document, current baseline, architecture, and ADR only when the corresponding facts or approved decisions actually change.
9. Do not add 3D, animation, CMS, backend, or unrelated dependencies outside the scope defined by the blueprint and an approved task.

---

This document is the continuity anchor. The blueprint remains the authority for product direction and implementation order.

### Latest owner confirmation — 2026-12-10

The owner confirmed Phase 4 browser review and Phase 5 implementation/performance checks. Phase 4 closed on 2026-12-08. Phase 5 closed on 2026-12-10 after CDN Brotli, CPU-throttled idle traces, and mobile fallback were reviewed. ADR-013 remains Accepted. The current blueprint phase is Phase 6 — Release Readiness.

## Phase 6 update — deployment verifier (milestone 2)

A Node-based deployment verifier is available as `npm run verify:deployment -- --url <origin>`. It checks deployed canonical/hreflang, localized metadata, robots/sitemap and alternates, Upwork-aware Home/Contact copy, HTTP 200/404 behavior, security headers, and cache policy against a Deploy Preview while expecting the production canonical origin `https://wahyukmr.netlify.app`. The initial controlled local HTTP fixture passed 303 assertions; subsequently, on 2026-12-12, the owner ran the verifier against the actual Deploy Preview and it returned 303 passed, 0 warnings, 0 failures. The owner-run output is live Deploy Preview evidence; a separate production-origin smoke check remains. See `docs/phase-6-deployment-verification.md`.

## Phase 6 update — static-output verifier correction

On 2026-12-12 the owner reported an initial `npm run check` failure at `scripts/verify-static-output.mjs:263` because an assertion expected `hreflang` before `href`. The application metadata implementation was not changed. The verifier was corrected to parse attributes independently of their serialization order, with focused regression tests. The corrected source subsequently passed `npm run check` with 27 tests and passed the owner-run Deploy Preview verifier with 303 checks, zero warnings, and zero failures. The initial failure is retained here as change history, not as an open issue. See `docs/phase-6-deployment-verification.md`.
