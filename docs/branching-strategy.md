# Branching Strategy

## Branch Model

Repository mempertahankan dua branch jangka panjang:

| Branch | Peran                   | Aturan                                                                      |
| ------ | ----------------------- | --------------------------------------------------------------------------- |
| `main` | Production-ready code   | Perubahan masuk melalui Pull Request dari `dev`, kecuali hotfix production. |
| `dev`  | Integration dan staging | Target Pull Request untuk fitur, bug fix, dan maintenance.                  |

## Supporting Branches

Semua supporting branches dibuat dari branch jangka panjang yang sesuai dan dihapus setelah Pull Request selesai.

| Prefix       | Tujuan                                                   | Base branch normal |
| ------------ | -------------------------------------------------------- | ------------------ |
| `feat/*`     | Fitur baru                                               | `dev`              |
| `fix/*`      | Bug fix non-production                                   | `dev`              |
| `chore/*`    | Maintenance, dependency, konfigurasi                     | `dev`              |
| `refactor/*` | Perubahan struktur tanpa mengubah perilaku yang dimaksud | `dev`              |
| `docs/*`     | Dokumentasi                                              | `dev`              |
| `test/*`     | Penambahan/perbaikan test                                | `dev`              |
| `hotfix/*`   | Perbaikan mendesak pada production                       | `main`             |

Contoh:

```text
feat/project-gallery

fix/mobile-navigation

chore/modernize-dependencies

refactor/hero-section

docs/update-deployment-guide

hotfix/production-route-error
```

## Standard Workflow

1. Sinkronkan `dev` dengan remote.
2. Buat supporting branch dari `dev`.
3. Implementasikan satu logical change.
4. Jalankan `npm run check`.
5. Commit dengan Conventional Commits.
6. Push branch dan buka Pull Request ke `dev`.
7. Tunggu GitHub Actions CI lulus dan selesaikan review yang diperlukan.
8. Gunakan **Squash and merge** untuk supporting branch ke `dev`.
9. Hapus supporting branch setelah merge.
10. Ketika `dev` siap release, buka Pull Request `dev` → `main`.

## Commands: Start Feature Work

Pastikan working tree bersih terlebih dahulu:

```bash
git status
```

Sinkronkan branch:

```bash
git fetch origin --prune
git switch dev
git pull --ff-only origin dev
```

Buat branch baru:

```bash
git switch -c feat/project-gallery
```

Setelah perubahan selesai:

```bash
git add .
git diff --cached --check
git commit -m "feat: add project gallery"
git push -u origin feat/project-gallery
```

Buka PR dengan base `dev`.

## Release Flow

- `dev` → `main` melalui Pull Request.
- CI harus lulus pada Pull Request.
- Gunakan **Create a merge commit** untuk release agar hubungan riwayat integration branch dengan production branch tetap terlihat.
- Setelah release, pastikan `dev` sudah memuat perubahan dari `main`.

## Hotfix Flow

1. Buat `hotfix/*` dari `main`.
2. Perbaiki masalah dan jalankan quality checks.
3. Buka PR ke `main`.
4. Setelah hotfix masuk `main`, sinkronkan perubahan `main` kembali ke `dev` melalui PR atau fast-forward jika memungkinkan.

Jangan biarkan hotfix hanya berada di `main`; branch development harus menerima perbaikan yang sama.

## Merge Policy

- Supporting branch → `dev`: Squash and merge.
- `dev` → `main`: Create a merge commit.
- Hotfix → `main`: merge melalui PR; setelah itu sinkronkan kembali ke `dev`.
- Hindari force push ke `main` dan `dev`.
- Jangan mengaktifkan aturan `Require linear history` jika release merge commit menjadi kebijakan repository.

## Branch Protection

Konfigurasi GitHub yang ditargetkan:

- Wajib Pull Request untuk `main` dan `dev`.
- Wajib status check `quality` berhasil.
- Wajib menyelesaikan review conversation sebelum merge.
- Blokir force push dan penghapusan branch.
- Approval reviewer dapat dibuat wajib jika ada collaborator. Untuk repository personal dengan satu contributor, jangan mewajibkan approval yang tidak dapat dipenuhi sendiri.

Aturan ini perlu diterapkan pada GitHub repository settings; file dokumentasi tidak mengaktifkannya secara otomatis.
