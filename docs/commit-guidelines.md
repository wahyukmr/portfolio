# Commit Message Guidelines

Proyek ini menggunakan **Conventional Commits** agar riwayat perubahan mudah dibaca, dicari, dan dirangkum ketika release.

## Format

```text
<type>(optional-scope): <short description>
```

Contoh:

```text
feat: add project gallery
fix(navigation): resolve mobile menu issue
chore(deps): update react router
```

## Commit Types

| Type       | Penggunaan                                                      |
| ---------- | --------------------------------------------------------------- |
| `feat`     | Menambahkan fitur baru.                                         |
| `fix`      | Memperbaiki bug.                                                |
| `docs`     | Perubahan dokumentasi saja.                                     |
| `style`    | Perubahan visual/formatting yang tidak mengubah logic aplikasi. |
| `refactor` | Restrukturisasi kode tanpa perubahan perilaku yang dimaksud.    |
| `test`     | Menambah atau memperbaiki test.                                 |
| `chore`    | Maintenance, konfigurasi, dan pekerjaan rutin.                  |
| `ci`       | Perubahan CI/CD atau automation.                                |
| `perf`     | Optimasi performa.                                              |

## Rules

- Gunakan deskripsi singkat dan jelas.
- Gunakan bentuk present/imperative yang konsisten, misalnya `add`, `fix`, `update`, bukan paragraf panjang.
- Awali deskripsi dengan huruf kecil kecuali penamaan khusus mengharuskan sebaliknya.
- Jangan akhiri subject dengan titik.
- Satu commit sebaiknya mewakili satu logical change.
- Gunakan scope bila membantu menjelaskan bagian proyek yang diubah.
- Jangan gabungkan perubahan fitur yang tidak berkaitan dalam satu commit.

## Examples

```text
feat(projects): add category filter
fix: prevent empty project submission
style(hero): adjust mobile spacing
refactor(navigation): extract menu component
test: add project card tests
docs: update environment setup
chore(deps): update development dependencies
ci: add pull request quality checks
perf(three-scene): reduce scene initialization cost
```

## Breaking Changes

Jika sebuah commit memperkenalkan breaking change, tambahkan `!` setelah type/scope atau gunakan footer `BREAKING CHANGE:`.

```text
feat(api)!: change project data structure

BREAKING CHANGE: project items now require a category field.
```

## Before Committing

```bash
git status
git diff --cached --check
npm run check
```

Husky dan lint-staged juga akan memeriksa file yang di-stage jika hook telah diaktifkan. Hook lokal tidak menggantikan CI di GitHub.
