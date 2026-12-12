# Architecture Overview

## Purpose

Dokumen ini mencatat arsitektur dan implementasi yang menjadi baseline repository pada 2026-12-08, dengan verifikasi Phase 5 owner-confirmed hingga 2026-12-10. Keberadaan kode atau script tidak otomatis berarti seluruh quality check dan deployment sudah lulus; status verifikasi dicatat terpisah.

## Technology Stack

| Area              | Teknologi / versi pada manifest                                     | Peran                                                                                                                                                                         |
| ----------------- | ------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Runtime           | Node.js 24.22.1; `engines.node: >=24.22.1 <25`                      | Runtime lokal, CI, dan build Netlify.                                                                                                                                         |
| Package manager   | npm 11.19.1; `package-lock.json`                                    | Instalasi dependency yang terkunci.                                                                                                                                           |
| UI                | React 19.3.x                                                        | Komponen antarmuka.                                                                                                                                                           |
| Framework/routing | React Router 8.5.x, Framework Mode                                  | Routing, route modules, type generation, SSG/prerender.                                                                                                                       |
| Build tool        | Vite 8.4.x                                                          | Development server dan bundling melalui plugin React Router.                                                                                                                  |
| Styling           | Tailwind CSS 4.3.x                                                  | Styling melalui `@tailwindcss/vite`.                                                                                                                                          |
| Language          | TypeScript 6.0.x                                                    | Static type checking.                                                                                                                                                         |
| Hosting           | Netlify                                                             | Hosting static build dan deployment.                                                                                                                                          |
| Animation / 3D    | React Three Fiber 9.8.x, Three.js 0.187.x; GSAP 3.15.x, Drei 10.7.x | R3F/Three.js dipakai oleh kandidat scene hero Phase 5. GSAP dan Drei belum dipakai oleh scene ini; jangan menambah motion hanya untuk memakai dependency yang sudah tersedia. |
| Localization      | i18next 27.2.x, react-i18next 18.0.x                                | Resource dan integrasi bahasa Indonesia/Inggris.                                                                                                                              |
| Project content   | YAML 2.9.x, Zod 4.6.x, Marked 18.4.x                                | Parsing frontmatter, validasi metadata, dan rendering Markdown dengan renderer terbatas.                                                                                      |

Versi di tabel merangkum rentang dependency pada `package.json`; resolusi persis berada di `package-lock.json`. Periksa lockfile sebelum mengubah dependency.

## Application and Rendering

- `app/routes.ts` mendefinisikan root language redirect, layout bahasa, Home, About, Projects, project detail, dan not-found routes.
- Route konten menggunakan parameter `:lang`; nilai yang diterima aplikasi hanya `en` dan `id`. Parameter bahasa yang tidak didukung tidak dialihkan ke Home, tetapi menghasilkan tampilan not-found.
- `react-router.config.ts` menetapkan `ssr: false`, mengekstrak route templates, lalu membangun seluruh URL prerender dari locale dan direktori project. Template parameter yang belum didukung, direktori project yang hilang, slug tidak valid, atau file terjemahan EN/ID yang hilang akan menggagalkan build.
- `app/lib/site-config.ts` menjadi sumber daftar locale, validasi origin, dan canonical production origin `https://wahyukmr.netlify.app`. Netlify `URL` harus sama dengan origin tersebut; local build memakai origin tersebut secara default atau `VITE_SITE_URL` untuk pengujian origin alternatif.
- `app/lib/projects.ts` memuat Markdown dan image assets secara eager saat build, lalu mengurutkan project featured sebelum supporting. `getSelectedProjects()` memilih satu featured dan satu supporting entry untuk Home.
- `app/lib/project-content.ts` menggunakan parser YAML, Zod strict schema, dan Marked custom renderer. Metadata project mencakup `status`, `role`, dan `contribution`; cover memerlukan `coverAlt` dan `coverKind` (`screenshot`, `illustration`, atau `diagram`). Raw HTML ditampilkan sebagai teks; link/image dengan protokol yang tidak diizinkan tidak dirender sebagai URL aktif.
- Layout locale mengeluarkan canonical, hreflang, dan `og:url` dari satu origin. Halaman indexable menyediakan Open Graph title/description dan Twitter title/description. Social preview image sengaja belum ditetapkan; cover ilustrasi konseptual tidak dipakai sebagai gambar sosial agar tidak terlihat seperti screenshot produk.
- `ThemeProvider` berada pada root document layer. Preferensi `light`, `dark`, atau `system` disimpan di `localStorage` dengan key `theme`, kemudian diterapkan ke class `.dark` pada `<html>`. Inline initialization script berjalan sebelum hydration.
- `vite.config.ts` mengaktifkan React Router, Tailwind CSS, dan image optimizer.
- `app/components/three/HeroVisual.tsx` mengatur progressive enhancement untuk visual hero: SVG tetap tersedia di HTML, sedangkan Canvas hanya diimpor setelah elemen mendekati viewport pada desktop fine-pointer tanpa reduced-motion.
- `app/components/three/HeroSceneCanvas.tsx` mendefinisikan satu scene dekoratif prosedural. Tidak ada GLB/FBX/texture eksternal, continuous `useFrame`, preload, atau GSAP timeline. Canvas memakai `frameloop="demand"`, DPR maksimum 1.25, low-power preference, tanpa shadows, dan tanpa preserveDrawingBuffer.
- Arsip model/texture/video lama yang tidak direferensikan source aktif berada di `archive/legacy-3d-assets/`, di luar Vite `public/` agar tidak masuk static deployment.

## Approved Rendering Strategy (ADR-010)

- React Router Framework Mode memakai `ssr: false`; tidak ada runtime SSR untuk MVP. React Router tetap menjalankan server build untuk menghasilkan HTML prerender.
- HTML untuk semua canonical content routes EN/ID dan setiap project yang dipublikasikan dihasilkan pada build time.
- Root `/` diprerender sebagai dokumen ringan yang melakukan redirect client-side berdasarkan `preferred_lang` valid, lalu browser language, lalu fallback `en`. Tautan manual EN/ID tetap tersedia pada dokumen root.
- Navigasi setelah hydration ditangani React Router di browser. Perubahan konten memerlukan build dan deployment ulang.
- `public/404.html` adalah custom error page static yang tidak membutuhkan React hydration. File ini menghormati locale dari URL/preference/browser dan preferensi theme.
- Netlify tidak menggunakan catch-all rewrite HTTP 200. URL yang tidak mempunyai file hasil prerender dilayani sebagai HTTP 404 oleh static `404.html`. Akses langsung ke file generated `__spa-fallback.html` diarahkan secara eksplisit ke `/404.html` dengan status 404.
- Route not-found React tetap dipakai untuk navigasi internal ketika aplikasi sudah aktif. Route UI tersebut tidak menggantikan HTTP 404 dari hosting.

ADR-010 disetujui pada 2026-12-05. Implementasi static delivery diperbarui pada 2026-12-07. Lihat `docs/decision-log.md`.

## Canonical URL, Sitemap, and Robots

- `URL` adalah environment variable Netlify yang berisi primary site URL. Nilai ini dipakai sebagai canonical origin ketika build pada Netlify.
- `PRODUCTION_SITE_URL` pada `app/lib/site-config.ts` adalah `https://wahyukmr.netlify.app`. Netlify `URL` diverifikasi terhadap nilai tersebut pada setiap Netlify build, termasuk Deploy Preview; `URL` mewakili primary site origin dan bukan URL unik preview.
- Local build memakai production origin sebagai default. `VITE_SITE_URL` hanya untuk uji lokal dengan origin alternatif.
- `sitemap.xml` dan `robots.txt` selalu dibuat dengan origin yang sama. Static-output verifier memastikan sitemap, canonical, Open Graph URL, dan robots menggunakan origin terkonfirmasi.
- `sitemap.xml` memuat halaman canonical locale dan project detail. Root redirect `/` serta halaman 404 tidak dimasukkan. Generator tidak membuat `lastmod` atau `priority` palsu.
- `robots.txt` dibuat/ditimpa pada tahap build agar referensi sitemap menggunakan origin yang sama.

## Security and Cache Headers

- Netlify menerapkan `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`, dan Permissions Policy yang menonaktifkan camera, microphone, dan geolocation karena portfolio tidak memerlukan API tersebut.
- Content Security Policy saat ini sengaja dibatasi pada `base-uri 'self'`, `object-src 'none'`, dan `frame-ancestors 'none'`. Ini bukan CSP penuh; kebijakan script/style yang lebih ketat harus mempertimbangkan inline theme/bootstrap dan output React Router terlebih dahulu.
- `/assets/*` memakai immutable cache karena nama file Vite ber-hash. `/fonts/*` memakai `max-age=0, must-revalidate` karena file font di `public/fonts/` menggunakan nama stabil, bukan content hash. `robots.txt`, `sitemap.xml`, dan `404.html` juga memakai no-cache/revalidation policy.
- Source config telah ditinjau; HTTP headers aktual masih harus diperiksa pada Deploy Preview dan production.

## Build and Quality Gates

Quality scripts di `package.json`:

- `npm run typecheck`: generate React Router types lalu jalankan TypeScript.
- `npm test`: uji parser frontmatter, required project metadata, kelengkapan metadata cover, featured/supporting positioning, escaping raw HTML, dan URL Markdown yang tidak aman.
- `npm run lint`: ESLint.
- `npm run format:check`: Prettier.
- `npm run build`: production build lalu verifikasi file prerender, static 404, Netlify redirect policy, robots, dan sitemap.
- `npm run check`: menjalankan seluruh pemeriksaan di atas secara berurutan.

Build verifier memastikan route output ada untuk seluruh locale dan setiap project. HTTP status aktual tetap harus diuji pada Netlify Deploy Preview karena verifikasi file build lokal tidak bisa membuktikan respons CDN/hosting.

## Runtime and Deployment Boundaries

- `.nvmrc` dan `.node-version` mematok Node.js `24.22.1`; CI memilih `.nvmrc` dan memverifikasi kedua file identik.
- `package.json` membatasi Node pada `>=24.22.1 <25` dan menyatakan npm `11.19.1` melalui `packageManager`.
- GitHub Actions memasang npm `11.19.1` secara eksplisit sebelum `npm ci`; Netlify memakai `NPM_VERSION = "11.19.1"`.
- `netlify.toml` menetapkan Node `24.22.1` dan publish directory `build/client`.
- `main` menjadi production branch; `dev` menjadi integration/staging branch sesuai pengaturan repository/Netlify yang tetap perlu diverifikasi secara eksternal.
- `node_modules/`, generated types, cache, build output, `.netlify/`, dan environment secrets tidak disimpan di source archive.

## Known Gaps and Verification Status

- The user confirmed that the full `npm run check` passes on the 2026-12-07 baseline after the root redirect/static-output verifier correction. This is owner-reported verification; the command was not independently rerun in the audit container.
- Source includes a global `:focus-visible` indicator, a skip link to the focusable main region, Escape handling for the mobile navigation, and a `prefers-reduced-motion` policy. The current candidate has narrowed focus-outline suppression so the skip-link target can retain a visible keyboard outline and disables the project-cover hover transform for reduced-motion users. The owner confirmed the Phase 4 quality gate and remaining browser review passed on 2026-12-08; see `phase-4-manual-qa.md`.
- The owner confirms light theme and the open mobile navigation state work as expected. On 2026-12-08 the owner also confirmed that the remaining Phase 4 browser review meets expectations; Phase 4 is closed. Do not repeat those checks unless a regression appears.
- Phase 5 candidate now includes a lazy-loaded procedural R3F hero scene with a static SVG fallback, explicit WebGL context-loss handling, demand rendering, capped DPR, and reduced-motion/mobile eligibility gating. The Phase 5 candidate is not yet owner-verified; its full quality gate and browser/device review are pending.
- Legacy model/texture/video assets are not referenced by the active app and have been moved out of `public/` into `archive/legacy-3d-assets/`; no archived asset is loaded by the current procedural scene.
- Accepted ADR-013 records the lazy procedural hero-scene strategy. Phase 5 closed on 2026-12-10 after owner-confirmed CDN Brotli, CPU-throttled idle traces, and mobile fallback review; see `phase-5-performance-review.md`.
- Deployment HTTP checks for known routes (200), unknown routes (404), and `/__spa-fallback.html` (404) remain mandatory on a Netlify Deploy Preview.
- The actual production domain and deployed status must be verified from Netlify. Do not substitute a guessed domain.
- ESLint 9 is retained as a compatibility hold because the current React/accessibility plugin set has not yet been migrated as a group to ESLint 10. Review this before the next major tooling refresh.
- `@types/node` is aligned to Node.js major 24 (`24.19.4`) with a matching `undici-types` 7.24.6 lock entry.
- See `PROJECT_CONTEXT.md` for the authoritative blueprint phase status and the next agreed product milestone.
