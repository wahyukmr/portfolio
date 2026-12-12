# Repository and Deployment Maintenance Checklist

**Purpose:** menjaga toolchain, Git workflow, CI, dependency, dan hosting. Dokumen ini bukan roadmap produk dan tidak memiliki nomor fase implementasi.

Urutan pengembangan portfolio tetap mengikuti [PORTFOLIO_IMPLEMENTATION_BLUEPRINT_UPDATED.md](./PORTFOLIO_IMPLEMENTATION_BLUEPRINT_UPDATED.md). Status fase produk diringkas di [PROJECT_CONTEXT.md](./PROJECT_CONTEXT.md).

## Local toolchain and quality gate

- [x] Pin Node.js `24.22.1` melalui `.nvmrc` dan `.node-version`.
- [x] Pin npm `11.19.1` melalui `packageManager`, verifikasi script, CI, dan konfigurasi Netlify.
- [x] Test, typecheck, ESLint, Prettier, production build, dan static-output verifier tersedia di `npm run check`.
- [x] **Owner-reported:** pengguna mengonfirmasi `npm run check` lulus tanpa error pada baseline 2026-12-07 setelah `PORTFOLIO_ROOT_REDIRECT_CHECK_FIX_2026-12-07`.
- [ ] Catat hasil clean install `npm ci` secara terpisah pada baseline berikutnya bila belum dilakukan dalam sesi yang sama.

## Git and CI — requires repository access

- [ ] Verifikasi branch lokal/remote `main` dan `dev`, branch aktif, HEAD, dan working-tree status.
- [ ] Verifikasi GitHub Actions workflow berjalan pada PR menuju `dev` dan `main`.
- [ ] Verifikasi `quality` menjadi required status check pada ruleset/branch protection.
- [ ] Uji PR untuk memastikan CI benar-benar memblokir merge saat quality gate gagal.
- [ ] Tinjau Dependabot PR, target branch, grouping, dan security update.

## Netlify — requires deploy/project access

- [ ] Verifikasi `main` sebagai production branch dan `dev` sebagai branch deploy bila staging dipakai.
- [ ] Pastikan build command, publish directory `build/client`, Node.js `24.22.1`, dan npm `11.19.1` cocok dengan source.
- [ ] Pastikan primary site URL tersedia untuk canonical metadata; jangan menebak domain.
- [ ] Uji Deploy Preview dan HTTP status seluruh route dikenal/tidak dikenal.
- [ ] Verifikasi headers, redirects, robots, sitemap, dan route fallback pada host aktual.

## Ongoing maintenance

- [ ] Tinjau Dependabot dan security advisories secara berkala.
- [ ] Jalankan `npm run check` sebelum PR.
- [ ] Sinkronkan `package.json` dan `package-lock.json` untuk setiap perubahan dependency.
- [ ] Perbarui changelog dan Git tag saat release.
- [ ] Evaluasi update Node.js 24 dan dependency secara berkala dengan pemeriksaan kompatibilitas.
- [ ] Perbarui dokumentasi jika keputusan atau konfigurasi aktual berubah.

Checklist di atas merekam pekerjaan operasional. Item yang memerlukan GitHub/Netlify tidak boleh ditandai selesai hanya berdasarkan source ZIP.
