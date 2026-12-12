# Environment Setup

## Requirements

- Node.js **24.22.1** untuk environment lokal yang dipatok saat ini.
- npm **11.19.1**, dipasang eksplisit di CI dan dipatok melalui `NPM_VERSION` pada Netlify.
- Git.
- Akses ke repository GitHub.
- Netlify CLI hanya jika diperlukan oleh workflow development lokal.

Proyek menggunakan npm dan `package-lock.json`. Jangan mencampur npm, Yarn, dan pnpm dalam satu workflow tanpa keputusan migrasi package manager yang disengaja.

## Node.js Version

File `.nvmrc` dan `.node-version` di root repository sama-sama berisi:

```text
24.22.1
```

Gunakan Node.js 24.22.1 sesuai pin repository. React Router 8 mensyaratkan Node.js 22.22 atau lebih baru; pin Node 24 dipilih sebagai runtime proyek yang konsisten.

Dengan NVM:

```bash
nvm install 24.22.1
nvm use 24.22.1
npm install --global npm@11.19.1
node --version # v24.22.1
npm --version  # 11.19.1
```

`package.json` menegakkan rentang runtime dan package manager:

```json
"engines": {
  "node": ">=24.22.1 <25"
},
"packageManager": "npm@11.19.1"
```

`.nvmrc` adalah pilihan versi lokal yang spesifik. `engines.node` mendeskripsikan rentang kompatibilitas package. Jika versi Node diperbarui, ubah `.nvmrc`, evaluasi `engines.node`, dan perbarui konfigurasi CI/deployment secara konsisten.

## Clone and Install

```bash
git clone <repository-url>
cd <repository-directory>
nvm use 24.22.1
npm install --global npm@11.19.1
npm ci
```

`npm ci` menggunakan lockfile yang tersimpan dan akan gagal jika `package.json` dan `package-lock.json` tidak sinkron. Jika dependency memang diubah, jalankan `npm install`, tinjau perubahan kedua file, lalu commit keduanya.

## Development Commands

```bash
npm run dev
```

Quality checks:

```bash
npm run typecheck
npm run lint
npm run format:check
npm run build
```

Atau jalankan seluruh pemeriksaan melalui:

```bash
npm run check
```

Nama dan ketersediaan script mengikuti `package.json` di branch yang sedang digunakan.

## Environment Variables

Canonical production origin yang telah dikonfirmasi adalah `https://wahyukmr.netlify.app` dan ditetapkan melalui `PRODUCTION_SITE_URL` pada `app/lib/site-config.ts`.

- Build lokal di luar Netlify memakai origin production tersebut secara default agar canonical, hreflang, sitemap, dan robots konsisten.
- `VITE_SITE_URL` hanya digunakan bila sengaja menguji origin lokal/alternatif. Nilainya harus berupa origin HTTPS tanpa path, query, atau hash.
- Build Netlify memakai built-in environment variable `URL`, yaitu primary site URL Netlify. Kode memeriksa bahwa nilai tersebut sama dengan `PRODUCTION_SITE_URL`. Jika berbeda, build gagal dan domain harus direkonsiliasi terlebih dahulu.
- Jangan memakai `DEPLOY_URL` atau `DEPLOY_PRIME_URL` sebagai canonical origin. Keduanya mewakili URL deploy/preview, bukan primary site URL.

Bila domain production berubah, perbarui `PRODUCTION_SITE_URL`, pengujian static output, dan dokumentasi dalam satu perubahan yang ditinjau.

Jangan commit `.env`, `.env.local`, credentials, API tokens, atau private keys. Prefix dan aturan variabel yang dapat diekspos ke browser harus mengikuti framework dan kebutuhan aplikasi. Jangan menaruh secret server-side pada variabel yang dikirim ke client.

## Netlify Environment

Target branch:

- Production branch: `main`.
- Staging/branch deploy: `dev`, jika branch deploy diaktifkan.
- Pull Request: gunakan Deploy Preview jika integrasi Git Netlify tersedia.
- Primary site URL: gunakan nilai Netlify `URL` untuk canonical URL, hreflang, sitemap, dan robots.

Tempatkan `.nvmrc` di base directory Netlify. Netlify mendukung `.nvmrc` untuk memilih versi Node pada build; file ini dapat mengesampingkan pengaturan versi Node pada Netlify UI. Pastikan base directory mengarah ke lokasi `.nvmrc` yang benar.

## Repository Hygiene

Pastikan file/folder berikut tidak di-commit:

- `node_modules/`
- `build/`, `dist/`, `coverage/`
- `.react-router/`, `.netlify/`, `.vite/`
- `.env*`, kecuali file contoh yang secara eksplisit diizinkan oleh `.gitignore`
- log, cache, dan file sementara

`package.json`, `package-lock.json`, `.nvmrc`, `.env.example`, dan konfigurasi proyek harus disimpan di Git.
