# Decision Log

Dokumen ini mencatat keputusan teknis yang disepakati. Status implementasi tetap harus diverifikasi di repository dan layanan terkait; keputusan yang tercatat belum tentu sudah diterapkan.

## ADR-001: Retain `main` and `dev`

- **Status:** Accepted
- **Decision:** Pertahankan branch jangka panjang `main` dan `dev`.
- **Context:** Kedua branch sudah ada di repository. Dokumen lama menyebut `develop`, tetapi nama branch yang diinformasikan saat ini adalah `dev`.
- **Reason:** `main` menjadi production branch dan `dev` menjadi integration/staging branch. Menghapus atau mengganti nama branch tidak memberi manfaat yang cukup untuk saat ini.
- **Consequences:** Supporting branches dibuat dari `dev`; release dilakukan melalui PR `dev` → `main`. Periksa integrasi Netlify dan branch protection agar menggunakan nama `dev`.

## ADR-002: Pin local Node.js to 24.22.1

- **Status:** Accepted
- **Decision:** Gunakan Node.js `24.22.1` melalui `.nvmrc`.
- **Compatibility range:** `engines.node` menggunakan `>=24.22.1 <25` agar patch release Node 24 yang lebih baru dapat digunakan.
- **Reason:** Versi runtime perlu konsisten antara developer, CI, dan Netlify.
- **Consequences:** `.nvmrc` dan `.node-version` menjadi pilihan versi lokal/CI yang spesifik; `engines.node`, GitHub Actions, dan Netlify harus selaras. npm dipatok melalui `packageManager`, dipasang eksplisit di CI, dan dikonfigurasi lewat `NPM_VERSION` pada Netlify. Evaluasi security releases Node 24 secara berkala dan perbarui pin ketika versi baru disetujui.

## ADR-003: Retain React Router 8 and Vite 8 for this modernization phase

- **Status:** Accepted — revised 2026-12-03
- **Supersedes:** Previous ADR-003, which required React Router 7 and Vite 7.
- **Decision:** Pertahankan major React Router 8 dan Vite 8 sebagai baseline proyek. Jangan melakukan downgrade ke major 7 hanya untuk mengikuti keputusan ADR sebelumnya.
- **Context:** Working tree hasil modernisasi sudah menggunakan React Router 8 dan Vite 8. Setelah meninjau konflik tersebut, keputusan proyek adalah mempertahankan major 8 dan memperbarui ADR agar dokumentasi sesuai dengan arah yang dipilih.
- **Reason:** Menghindari rollback major yang tidak diinginkan dan menjadikan dependency yang sedang digunakan sebagai baseline untuk proses stabilisasi berikutnya.
- **Compatibility baseline:** Proyek ini menggunakan Node.js 24.22.1, React 19.3.x, React Router 8.5.x, dan Vite 8.4.x pada manifest/lockfile. Validasi kompatibilitas mengikuti versi yang benar-benar terkunci dan hasil pemeriksaan repository; jangan menganggap flag Vite Environment API lama aktif karena `react-router.config.ts` saat ini tidak mendeklarasikannya.
- **Consequences:** `package.json`, `package-lock.json`, konfigurasi, dokumentasi, dan CI harus konsisten dengan major 8. Kompatibilitas source code, plugin, toolchain, dan deployment belum dianggap terbukti hanya berdasarkan versi dependency; semuanya harus diverifikasi melalui instalasi bersih, typecheck, lint, build, dan pemeriksaan deployment. Perubahan major berikutnya memerlukan ADR dan pekerjaan migrasi tersendiri.

## ADR-004: Use npm and commit the lockfile

- **Status:** Accepted
- **Decision:** Gunakan npm dan simpan `package-lock.json` di Git.
- **Reason:** `npm ci` memberikan instalasi yang konsisten di mesin lokal/CI berdasarkan lockfile.
- **Consequences:** Perubahan dependency harus meninjau dan meng-commit `package.json` serta `package-lock.json` bersama-sama.

## ADR-005: Keep ESLint and Prettier separate

- **Status:** Accepted
- **Decision:** ESLint menangani linting; Prettier menangani formatting. Gunakan `eslint-config-prettier` untuk menonaktifkan konflik formatting.
- **Reason:** Tanggung jawab tooling lebih jelas dan konfigurasi lebih mudah dipelihara.
- **Consequences:** Jalankan `lint`, `format:check`, `typecheck`, dan `build` secara terpisah atau melalui script gabungan `check`.

## ADR-006: Use Husky and lint-staged for pre-commit checks

- **Status:** Accepted
- **Decision:** Jalankan ESLint/Prettier pada file staged melalui Husky dan lint-staged.
- **Reason:** Menemukan masalah sederhana sebelum commit tanpa memeriksa seluruh repository pada setiap commit.
- **Consequences:** Hook lokal membantu developer, tetapi tidak menggantikan pemeriksaan penuh GitHub Actions.

## ADR-007: Require CI for Pull Requests

- **Status:** Accepted
- **Decision:** GitHub Actions menjalankan typecheck, lint, format check, dan production build pada PR ke `dev` dan `main`.
- **Reason:** Menjaga branch integrasi dan production tetap dalam kondisi buildable.
- **Consequences:** `quality` menjadi required status check setelah workflow aktif dan status check tersedia di GitHub.

## ADR-008: Use Netlify for production and optional staging deploy

- **Status:** Accepted
- **Decision:** `main` menjadi production branch Netlify; `dev` dapat digunakan sebagai branch deploy/staging.
- **Reason:** Memberikan tempat validasi sebelum perubahan mencapai production.
- **Consequences:** Konfigurasi production branch dan branch deploy harus diatur pada Netlify. Pastikan base directory memuat `.nvmrc`.

## ADR-009: Keep theme preference in the root document layer

- **Status:** Accepted
- **Decision:** Kelola preferensi theme browser melalui satu theme store yang dipasang di root document `Layout`, di luar subtree route. Simpan pilihan `light`, `dark`, atau `system` di `localStorage`; terapkan resolved theme pada class `.dark` di elemen `<html>`.
- **Context:** Pada SSG, preferensi pengguna tidak tersedia ketika HTML dibuat. Theme perlu diinisialisasi di browser sebelum hydration dan tetap konsisten ketika route normal atau error boundary dirender.
- **Reason:** Root document layer bertahan ketika komponen route diganti. Satu store mencegah ThemeToggle menjadikan class DOM sebagai satu-satunya sumber preferensi, sementara inline initialization script mengurangi flash pada initial load.
- **Consequences:** Theme store mengamati perubahan class pada `<html>` dan menyelaraskannya kembali dengan preferensi aktif; perubahan preferensi dari tab lain dan perubahan OS pada mode `system` juga disinkronkan. Static-host HTTP 404 tetap merupakan persoalan deployment terpisah dan tidak diselesaikan hanya dengan rendering not-found UI.

## ADR-010: Use full SSG without runtime SSR

- **Status:** Accepted — 2026-12-05
- **Decision:** Gunakan React Router Framework Mode dengan `ssr: false`. Generate HTML untuk seluruh canonical content routes pada build time: Home, About, Projects, Contact, dan setiap published project detail dalam locale EN/ID. Aplikasi tidak menggunakan runtime SSR untuk MVP.
- **Root route:** `/` menjadi dokumen statis ringan yang menjalankan client-side language preference redirect. Urutan pilihan adalah `preferred_lang` yang valid di `localStorage`, bahasa browser, lalu fallback `en`. Redirect menggunakan client navigation dengan `replace`.
- **Navigation:** Setelah aplikasi aktif, navigasi antar-route ditangani React Router di browser. Project content berasal dari file yang dikontrol repository dan dimasukkan ke daftar prerender saat build.
- **Unknown URLs:** Hosting harus mengembalikan HTTP 404 sebenarnya untuk URL yang tidak mempunyai file prerender. Gunakan static `404.html` atau mekanisme Netlify ekuivalen. Jangan memakai catch-all rewrite berstatus 200 untuk semua URL yang tidak ditemukan. Client-side not-found route tetap menangani navigasi internal ketika sesuai.
- **Context:** Portfolio MVP adalah platform publik berbasis konten. Konten dan project diketahui pada build time; MVP tidak memiliki authentication, akun, database, request-time personalization, atau API backend yang membutuhkan rendering server.
- **Alternatives considered:** Runtime SSR untuk seluruh route; hybrid SSR + prerender; SSG dengan catch-all SPA fallback 200. Ketiganya tidak dipilih untuk MVP karena tidak ada kebutuhan request-time HTML, sementara fallback 200 mengaburkan status URL yang tidak dikenal.
- **Reason:** SSG sesuai dengan sifat konten, menyederhanakan hosting statis/CDN, menghindari runtime server yang tidak dibutuhkan, dan menyediakan HTML awal untuk halaman publik serta crawler.
- **Consequences:** Perubahan konten membutuhkan build dan deployment ulang. Data yang dipersonalisasi saat request, server actions, session, dan runtime API berada di luar scope MVP dan memerlukan ADR baru jika kelak dibutuhkan. Theme dan language preference yang spesifik pengguna ditangani di browser. Build harus menghasilkan seluruh route yang dipublikasikan dan memvalidasi kelengkapan locale.
- **Implementation requirements:** Pastikan root `/` memiliki dokumen statis; pastikan seluruh canonical EN/ID routes dan project details diprerender; setiap direktori project yang dipublikasikan wajib memiliki `en.md` dan `id.md` atau build harus gagal; sediakan static 404; hapus Netlify wildcard rewrite berstatus 200; lindungi akses langsung ke `__spa-fallback.html`; verifikasi direct load, refresh, in-app navigation, canonical URL, dan status HTTP 404 pada deployment preview.

## ADR-011: Parse project frontmatter with YAML and a constrained Markdown renderer

- **Status:** Accepted — 2026-12-07
- **Decision:** Gunakan package `yaml` untuk membaca frontmatter, Zod strict schema untuk memvalidasi metadata, dan custom renderer Marked untuk merender Markdown tanpa mengaktifkan raw HTML sebagai markup. Link dan image hanya dirender jika URL menggunakan protokol yang diizinkan.
- **Context:** Parser frontmatter manual sebelumnya hanya mendukung subset YAML yang sempit dan pernah rentan terhadap perubahan format array saat Prettier memformat file Markdown. Marked menghasilkan HTML dan tidak bertindak sebagai HTML sanitizer.
- **Reason:** Format konten harus dapat diparse secara konsisten, metadata harus tervalidasi, dan konten repository tidak boleh membuka jalur HTML/URL aktif yang tidak diperlukan.
- **Consequences:** `yaml` menjadi direct runtime dependency. Project metadata yang tidak sesuai schema akan menggagalkan build. Raw HTML ditampilkan sebagai teks. Markdown link menerima HTTP(S), mailto, dan tel; image menerima HTTP(S) atau URL relatif dengan protokol HTTP(S). Test otomatis memeriksa multiline YAML arrays, duplicate keys, unknown fields, raw HTML escaping, dan unsafe URL schemes.
- **Alternatives considered:** Mempertahankan parser custom; memakai regex untuk membatasi format; menerima raw HTML lalu hanya mengandalkan konten yang ditulis repository. Alternatif tersebut tidak dipilih karena lebih rapuh atau memperluas permukaan risiko yang tidak diperlukan untuk MVP.

## ADR-012: Use one verified site origin for SEO metadata

- **Status:** Accepted — 2026-12-07
- **Decision:** Gunakan Netlify built-in `URL` sebagai primary canonical origin pada deployment. Untuk build lokal di luar Netlify, `VITE_SITE_URL` opsional dapat dipakai. Jangan menulis placeholder domain ke canonical, hreflang, sitemap, atau robots.
- **Context:** Snapshot sebelumnya memakai beberapa domain placeholder yang berbeda. Itu menghasilkan canonical/sitemap yang tidak mengarah ke origin situs sebenarnya.
- **Reason:** Semua sinyal indeksasi harus menunjuk ke satu origin yang benar. Tidak mengeluarkan canonical/sitemap pada build lokal tanpa domain lebih aman daripada menghasilkan URL yang salah.
- **Consequences:** Build Netlify gagal jika `URL` tidak tersedia atau invalid. Build lokal tanpa `VITE_SITE_URL` sebelumnya tidak membuat canonical/hreflang atau sitemap; perilaku ini diperketat pada ADR-014 dengan origin production yang dikonfirmasi sebagai default.
- **Refinement:** ADR-014 menetapkan origin production spesifik dan validasi kesamaan Netlify `URL`.

## ADR-013: Use a lazy procedural hero sculpture with a static fallback

- **Status:** Accepted — 2026-12-08; Phase 5 performance review closed — 2026-12-10 (owner-confirmed quality gate, desktop visual, functional fallback/browser behavior, CDN Brotli, and CPU-throttled idle traces).
- **Decision candidate:** Render one decorative procedural sculpture in the Home hero using React Three Fiber and Three.js. Keep the renderer in a separate dynamically imported module; only attempt Canvas on viewports at least `64rem` wide with a fine pointer and `prefers-reduced-motion: no-preference`.
- **Rendering policy:** Keep a matching inline SVG visible until Canvas confirms readiness. Use `frameloop="demand"`, DPR `[1, 1.25]`, `powerPreference="low-power"`, no shadows, `preserveDrawingBuffer: false`, no `useFrame`, and no preload. Fall back to SVG on import/render errors or WebGL context loss.
- **Legacy assets:** Model/texture/video files with no references from the active source are moved out of `public/` into `archive/legacy-3d-assets/`. They remain in the repository but are not copied into the public build output. The current scene does not use them.
- **Context:** Blueprint Phase 5 asks for one distinctive abstract/sculptural moment, an isolated scene, WebGL/context-failure fallback, reduced-motion policy, no unnecessary continuous rendering/preloading, and mobile/low-power handling. The existing public models and textures were not referenced by the active application; loading them would add asset requests without serving the current design.
- **Reason:** Preserve the Editorial × Immersive hierarchy while keeping primary copy/navigation independent from WebGL. A procedural scene avoids network/model-decoding cost; demand rendering avoids a permanent frame loop; static SVG preserves the composition without GPU support.
- **Alternatives considered:** Full-screen/continuous 3D experience; load existing humanoid/desk models; use GSAP or `useFrame` for perpetual rotation; display a static image only. These are not selected for this first candidate because they add visual competition, asset/renderer cost, or motion without a user task.
- **Consequences:** The hero scene is decorative only and is hidden from assistive technology. No semantic information is carried exclusively by the Canvas. The owner confirmed the quality gate and functional desktop/mobile/reduced-motion/WebGL fallback checks on 2026-12-08. The build reports `HeroSceneCanvas` at 919.79 kB minified / 242.95 kB gzip; on Netlify Deploy Preview the owner observed Brotli compression and approximately 230 kB transferred. CPU 4×/6× idle traces showed minimal Main-thread application scripting. The measured evidence does not justify a renderer refactor. Do not add animation or additional models, and do not raise the chunk warning limit merely to suppress the warning.
- **Verification outcome:** owner-reported `npm run check` passed (20 tests, typecheck, ESLint, Prettier, build, 13 prerendered routes, static-output verification); desktop scene screenshot and fallback behavior reviewed. On 2026-12-10 the owner observed `Content-Encoding: br` and ~230 kB transferred for a 920 kB resource on Netlify Deploy Preview. CPU 4×/6× idle traces showed minimal Main-thread application scripting; mobile emulation used static SVG with no Canvas. Phase 5 was accepted as complete. Exact scene-ready time, physical low-powered device, and isolated GPU attribution were not measured; no numeric budget or universal device claim is made.
- **References:** React Three Fiber Canvas API https://r3f.docs.pmnd.rs/api/canvas ; MDN `webglcontextlost` https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement/webglcontextlost_event .

## ADR-014: Fix the production origin and keep the public portfolio Upwork-safe

- **Status:** Accepted — 2026-12-11
- **Owner inputs:** Production origin is `https://wahyukmr.netlify.app`; the owner does not want personal contact details published on the portfolio while using it as a work sample in Upwork proposals. The default social preview image is deferred until real project screenshots are captured.
- **Canonical origin:** `PRODUCTION_SITE_URL` in `app/lib/site-config.ts` is the single confirmed production origin. Netlify's built-in `URL` (the primary site URL) must normalize to the same origin or the build fails. `DEPLOY_URL` and `DEPLOY_PRIME_URL` must not be used for canonical URLs. Local builds default to the confirmed origin; `VITE_SITE_URL` is an explicit override for intentional local-origin testing.
- **Contact policy:** Do not publish email addresses, phone numbers, physical addresses, social-media handles, or direct messaging identifiers on the portfolio. Home and Contact copy tell people who found the portfolio through Upwork to continue all pre-contract questions and discussions in Upwork Messages. Project repository/demo links remain as work evidence and are not presented as contact channels.
- **Search translation:** Remove `googlebot=notranslate`. The site publishes separate `/en` and `/id` pages with canonical/hreflang relationships; blocking Google's translated result titles/snippets works against the bilingual audience.
- **Social metadata:** All indexable pages provide localized Open Graph and Twitter title/description; canonical `og:url` is emitted by the locale layout. No default social image is fabricated. The E-commerce Analytics Dashboard cover is a concept illustration, so it is excluded from social images until a real project screenshot is available.
- **Security/cache:** Add `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, a limited Permissions Policy, and a deliberately scoped CSP (`base-uri`, `object-src`, `frame-ancestors`). Revalidate `robots.txt` and `sitemap.xml`; retain immutable caching for fingerprinted assets. This is not a full strict CSP; a script/style policy must be designed with the inline static bootstrap and framework output in mind.
- **Alternatives considered:** Use a hash-prefixed Deploy Preview as canonical; publish a public email/GitHub profile as the main contact CTA; keep `notranslate`; use the existing concept illustration as a social card; add a generic strict CSP. These are not selected because they either destabilize canonical URLs, increase Upwork policy risk, reduce translation reach, may misrepresent the study case, or risk blocking required scripts/styles.
- **Upwork-linked-site caveats:** Upwork's current portfolio guidance warns that linked sites and portfolio files must not contain contact details. The CookNify repository README currently links to the owner's GitHub profile in its author section; review that external surface before using the repository link in an Upwork portfolio item. Upwork also warns that some hosting domains, including certain `.app` domains, may not be accepted as portfolio web links, so `wahyukmr.netlify.app` must be tested in the actual portfolio editor. If rejected, use a supported custom domain or image/document samples.
- **Verification:** Source/build checks enforce the fixed origin in sitemap/canonical/OG URL, Home and Contact copy without direct contact links, and consistent OG/Twitter text metadata. Netlify deployment response headers, actual primary domain configuration, Upwork's acceptance of the `.app` hostname, linked-repository contact surfaces, and final social preview images remain release checks.
- **References:** Upwork contact-information policy https://support.upwork.com/hc/en-us/articles/360051749534-How-to-keep-your-contact-information-safe-on-Upwork ; Upwork portfolio guidelines https://support.upwork.com/hc/en-us/articles/360016144974-How-to-enhance-your-freelancer-profile ; Netlify build environment variables https://docs.netlify.com/build/configure-builds/environment-variables/ ; Google translated results https://developers.google.com/search/docs/appearance/translated-results .

## Review Policy

Tambahkan ADR baru jika keputusan berdampak pada stack, arsitektur, deployment, workflow Git, atau keamanan. Jangan menghapus keputusan lama tanpa catatan; ubah status menjadi superseded dan tautkan ke keputusan pengganti.

_Document updated 2026-12-11. ADR-010 records full SSG/static 404; ADR-011 records the content pipeline; ADR-012 records the initial canonical-origin policy, refined by ADR-014 for the confirmed production domain; ADR-013 accepts the lazy procedural hero-scene strategy; ADR-014 records Upwork-aware contact and Release Readiness metadata/security decisions. Blueprint Phase 6 is now active._
