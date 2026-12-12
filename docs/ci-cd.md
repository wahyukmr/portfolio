# CI/CD

## Objectives

CI/CD menjaga agar perubahan yang masuk ke branch penting sudah melewati pemeriksaan kualitas dan build. Target workflow proyek:

- Pull Request menuju `dev` atau `main` menjalankan CI.
- Push ke `dev` atau `main` menjalankan CI.
- CI menggunakan Node.js dari `.nvmrc`; `.node-version` harus berisi nilai yang sama.
- CI memasang npm `11.19.1` secara eksplisit sebelum `npm ci`; `packageManager` sendiri bukan mekanisme yang memasang npm untuk workflow npm.
- Dependency diinstal menggunakan `npm ci`.
- Job `quality` menjalankan `npm run check`.
- Netlify menangani Deploy Preview, branch deploy, dan production deploy sesuai konfigurasi repository.
- Netlify `URL` menjadi sumber canonical origin; jangan menulis domain placeholder di konfigurasi SEO.

## GitHub Actions Workflow

File workflow: `.github/workflows/ci.yml`.

Contoh baseline:

```yaml
name: CI

on:
  push:
    branches:
      - main
      - dev
  pull_request:
    branches:
      - main
      - dev
  workflow_dispatch:

permissions:
  contents: read

concurrency:
  group: ci-${{ github.workflow }}-${{ github.event.pull_request.number || github.ref }}
  cancel-in-progress: true

jobs:
  quality:
    name: quality
    runs-on: ubuntu-latest
    timeout-minutes: 15
    steps:
      - name: Checkout repository
        uses: actions/checkout@v7

      - name: Setup Node.js
        uses: actions/setup-node@v7
        with:
          node-version-file: .nvmrc
          cache: npm

      - name: Set npm version
        run: npm install --global npm@11.19.1

      - name: Verify toolchain versions
        run: |
          node --version
          npm --version
          node -e "if (process.version !== 'v24.22.1') process.exit(1)"
          test "$(npm --version)" = "11.19.1"
          test "$(cat .node-version)" = "$(cat .nvmrc)"

      - name: Install dependencies
        run: npm ci

      - name: Run quality checks
        run: npm run check
```

Job ID dan nama status check pada contoh adalah `quality`. Jika workflow atau job dinamai ulang, sesuaikan required status check di GitHub Rulesets/branch protection.

Untuk keamanan supply chain yang lebih ketat, pertimbangkan pinning GitHub Actions ke full commit SHA yang telah diverifikasi, lalu perbarui SHA secara berkala. Tag major seperti `@v7` lebih mudah dibaca dan dipelihara, tetapi tidak sekuat pinning SHA yang immutable.

## Required Checks and Branch Rules

Buat ruleset atau branch protection untuk `main` dan `dev`:

- Require a pull request before merging.
- Require status checks to pass.
- Pilih `quality` sebagai required status check setelah workflow pernah berjalan dan status check muncul di GitHub.
- Require conversation resolution before merging bila review conversation digunakan.
- Block force pushes.
- Block branch deletion.

Untuk `main`, pertimbangkan satu approval jika ada reviewer/collaborator lain. Untuk repository dengan satu contributor, approval wajib dapat menghalangi merge karena author tidak dapat menyetujui PR sendiri.

Jangan aktifkan `Require linear history` jika strategi release menggunakan merge commit dari `dev` ke `main`.

## Dependabot

Dependabot digunakan untuk mengusulkan update dependency, bukan menggabungkan update secara otomatis tanpa pemeriksaan.

File: `.github/dependabot.yml`.

Contoh:

```yaml
version: 2

updates:
  - package-ecosystem: npm
    directory: "/"
    target-branch: dev
    schedule:
      interval: weekly
      day: monday
      time: "09:00"
      timezone: "Asia/Jakarta"
    open-pull-requests-limit: 5
    groups:
      npm-minor-patch:
        patterns:
          - "*"
        update-types:
          - minor
          - patch
      npm-major:
        patterns:
          - "*"
        update-types:
          - major

  - package-ecosystem: github-actions
    directory: "/"
    target-branch: dev
    schedule:
      interval: weekly
      day: monday
      time: "09:00"
      timezone: "Asia/Jakarta"
```

Tinjau setiap PR Dependabot. Major updates harus diperiksa breaking changes-nya secara khusus. CI harus lulus sebelum merge.

## Netlify Deployment Strategy

Konfigurasi target:

| Context        | Branch / source | Kegunaan                                           |
| -------------- | --------------- | -------------------------------------------------- |
| Production     | `main`          | Situs portfolio live.                              |
| Branch deploy  | `dev`           | Staging untuk pengujian integrasi jika diaktifkan. |
| Deploy Preview | Pull Request    | Preview perubahan sebelum merge.                   |

Atur production branch di Netlify menjadi `main`. Aktifkan branch deploy untuk `dev` bila staging URL diperlukan. Pastikan `.nvmrc` dan `.node-version` berada di Netlify base directory dan berisi `24.22.1`. `netlify.toml` menetapkan `NODE_VERSION = "24.22.1"` dan `NPM_VERSION = "11.19.1"`. Pastikan primary site URL Netlify tersedia sebagai built-in `URL`; source menggunakannya untuk canonical metadata dan sitemap.

Jika branch deploy dapat diakses publik, evaluasi proteksi staging dan indexing mesin pencari. Jangan menganggap URL staging privat secara default.

## Secrets and Environment Variables

- Jangan menaruh secrets di file workflow, repository, atau source code.
- Gunakan GitHub Secrets/Variables hanya untuk kebutuhan CI yang benar-benar memerlukannya.
- Gunakan Netlify environment variables untuk build/deploy/runtime yang sesuai.
- Hindari memberikan permission token lebih luas dari kebutuhan job.
- Workflow baseline hanya memerlukan `contents: read`.

## Troubleshooting

| Gejala                         | Pemeriksaan                                                                                          |
| ------------------------------ | ---------------------------------------------------------------------------------------------------- |
| `npm ci` gagal                 | Pastikan `package.json` dan `package-lock.json` sinkron; gunakan versi npm yang kompatibel.          |
| Node version mismatch          | Pastikan `.nvmrc` benar dan berada di root/base directory yang digunakan.                            |
| Required check tidak ditemukan | Pastikan workflow sudah berjalan dan nama job/status check sesuai.                                   |
| Build gagal karena env         | Identifikasi environment variable wajib dan siapkan nilai nonrahasia atau GitHub Secret yang sesuai. |
| Netlify memakai Node berbeda   | Periksa base directory, `.nvmrc`, `NODE_VERSION`, dan pengaturan Dependency management.              |

## References

- [GitHub Actions documentation](https://docs.github.com/en/actions)
- [actions/checkout](https://github.com/actions/checkout)
- [actions/setup-node](https://github.com/actions/setup-node)
- [Dependabot configuration options](https://docs.github.com/en/code-security/dependabot/dependabot-version-updates/configuration-options-for-the-dependabot.yml-file)
- [Netlify build dependencies](https://docs.netlify.com/build/configure-builds/manage-dependencies/)
- [Netlify deploy overview](https://docs.netlify.com/deploy/deploy-overview/)
