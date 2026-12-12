# Project Documentation

Dokumentasi ini menjadi referensi kerja untuk pengembangan, pemeliharaan, dan release aplikasi portfolio.

> **Status implementasi:** dokumen ini mencatat target workflow dan keputusan yang telah disepakati. Keberadaan instruksi di sini tidak berarti seluruh konfigurasi sudah diterapkan. Periksa repository dan GitHub Settings untuk memastikan status aktual.

## Daftar dokumen

| Dokumen                                                                     | Isi                                                                                                                                       |
| --------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| [Implementation Blueprint](./PORTFOLIO_IMPLEMENTATION_BLUEPRINT_UPDATED.md) | Sumber otoritatif tujuan produk, scope, desain, dan urutan Phase 0–6.                                                                     |
| [Project Context](./PROJECT_CONTEXT.md)                                     | Handoff context, prioritas sumber kebenaran, status aktual per fase, dan next milestone.                                                  |
| [Architecture Overview](./architecture.md)                                  | Stack, pembagian tanggung jawab, rendering, dan batasan implementasi aktual.                                                              |
| [Current Baseline](./current-baseline.md)                                   | Snapshot source dan status verifikasi Portfolio Terkini per 2026-12-11.                                                                   |
| [Phase 4 Visual QA](./phase-4-visual-qa.md)                                 | Hasil review screenshot desktop/mobile, temuan visual, dan status QA.                                                                     |
| [Phase 4 Manual QA](./phase-4-manual-qa.md)                                 | Hasil browser review Phase 4 yang telah ditutup berdasarkan konfirmasi owner.                                                             |
| [Phase 5 Implementation](./phase-5-implementation.md)                       | Rancangan, implementasi kandidat, dan verifikasi 3D/motion hardening.                                                                     |
| [Phase 5 Performance Review](./phase-5-performance-review.md)               | Owner-observed CDN transfer, CPU-throttled idle traces, mobile fallback, limitations, and Phase 5 closure decision.                       |
| [Phase 6 Release Readiness](./phase-6-release-readiness.md)                 | Canonical SEO, Upwork-aware contact, security/cache headers, social-preview status, deployment verification, and release evidence ledger. |
| [Phase 6 External Link Audit](./phase-6-external-link-audit.md)             | Published project links, repository visibility, demo response, and Upwork-linked-site contact review.                                     |
| [Phase 6 Search Console](./phase-6-search-console.md)                       | URL-prefix property setup, ownership verification, sitemap submission, and indexing review.                                               |
| [Decision Log](./decision-log.md)                                           | ADR dan keputusan teknis yang telah disetujui.                                                                                            |
| [QA Checklist](./qa-checklist.md)                                           | Prosedur browser, routing, i18n, theme, accessibility, SEO, dan deployment lintas fase.                                                   |
| [Maintenance Checklist](./maintenance-checklist.md)                         | Toolchain, Git, CI, dependency, dan hosting; bukan roadmap produk.                                                                        |
| [Environment Setup](./environment.md)                                       | Node.js, npm, instalasi, environment variables, dan Netlify.                                                                              |
| [Code Quality](./code-quality.md)                                           | ESLint, Prettier, TypeScript, EditorConfig, Husky, dan lint-staged.                                                                       |
| [Branching Strategy](./branching-strategy.md)                               | Peran `main`, `dev`, feature branches, dan alur Pull Request.                                                                             |
| [Commit Guidelines](./commit-guidelines.md)                                 | Format Conventional Commits dan contoh pesan commit.                                                                                      |
| [CI/CD](./ci-cd.md)                                                         | GitHub Actions, Dependabot, branch protection, dan deployment Netlify.                                                                    |
| [Release Process](./release-process.md)                                     | Checklist release, Semantic Versioning, changelog, dan Git tags.                                                                          |

`roadmap.md` dipertahankan hanya sebagai pointer ke dokumen yang benar; jangan gunakan fase dari file tersebut.

## Prinsip kerja

1. `main` adalah branch production; `dev` adalah branch integrasi dan staging.
2. Pekerjaan fitur, perbaikan, dan maintenance dilakukan pada branch sementara yang dibuat dari `dev`.
3. Perubahan masuk ke `dev` atau `main` melalui Pull Request.
4. Pull Request harus melewati GitHub Actions CI sebelum dapat di-merge.
5. `package-lock.json` harus disimpan di Git dan instalasi CI menggunakan `npm ci`.
6. Jangan commit file rahasia seperti `.env` atau credentials.
7. Perbarui dokumen ini ketika keputusan atau workflow proyek berubah.

## Sumber kebenaran

Untuk product direction dan urutan fase, selalu mulai dari Implementation Blueprint. ADR yang Accepted mengatur keputusan teknis spesifik; Project Context menjelaskan status fase saat ini. Roadmap/maintenance checklist tidak boleh menggantikan blueprint.

- Versi Node.js lokal yang dipilih proyek: `.nvmrc` dan `.node-version` (keduanya harus identik).
- Rentang Node.js yang didukung: `engines.node` di `package.json`.
- Versi dependency yang terpasang: `package-lock.json`.
- Pemeriksaan lokal: scripts di `package.json`, termasuk test konten dan static output verification.
- Aturan merge dan status checks: GitHub repository settings.
- Branch production dan build settings: Netlify project settings.

## Cara menggunakan dokumentasi

Mulai dari [Environment Setup](./environment.md) untuk menyiapkan mesin lokal. Baca [Branching Strategy](./branching-strategy.md) sebelum membuat branch, lalu ikuti [Commit Guidelines](./commit-guidelines.md). Detail pemeriksaan otomatis ada di [CI/CD](./ci-cd.md).

## Active phase reference

- [Phase 6 — Release Readiness](./phase-6-release-readiness.md)
- [Phase 6 — Deployment Verification](./phase-6-deployment-verification.md)
