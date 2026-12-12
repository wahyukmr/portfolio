# Release Process

## Versioning

Proyek menggunakan Semantic Versioning dengan format:

```text
MAJOR.MINOR.PATCH
```

- MAJOR: perubahan yang tidak kompatibel dengan versi sebelumnya.
- MINOR: penambahan fitur yang tetap kompatibel.
- PATCH: perbaikan bug yang kompatibel.

Gunakan prefix `v` pada Git tag, misalnya `v1.2.0`.

## Release Preconditions

Sebelum release:

- `dev` telah melewati pengujian yang diperlukan.
- GitHub Actions CI berstatus sukses.
- Tidak ada perubahan penting yang belum di-commit.
- Environment variable production tersedia di Netlify.
- Perubahan yang relevan telah dicatat dalam `/CHANGELOG.md` jika changelog digunakan untuk release tersebut.
- Versi aplikasi dan dependency tidak mengalami perubahan yang tidak disengaja.

## Release Steps

1. Pastikan `dev` stabil dan up to date.
2. Perbarui `/CHANGELOG.md` dengan perubahan yang masuk dalam release.
3. Buka Pull Request `dev` → `main`.
4. Tunggu required CI check lulus dan lakukan review.
5. Merge menggunakan **Create a merge commit**.
6. Pastikan production deployment Netlify berhasil.
7. Checkout `main` yang sudah diperbarui dan buat annotated Git tag.
8. Push tag ke GitHub.
9. Sinkronkan perubahan release/hotfix dari `main` kembali ke `dev`.

## Example Commands

```bash
# Update local main after the PR has been merged
git fetch origin --prune
git switch main
git pull --ff-only origin main

# Create an annotated release tag
git tag -a v1.0.0 -m "Release v1.0.0"

# Push the tag
git push origin v1.0.0
```

Tag harus dibuat pada commit release yang sudah masuk ke `main`, bukan pada feature branch.

## Synchronize dev After Release

Jika `dev` masih merupakan ancestor dari `main`, fast-forward dapat dilakukan:

```bash
git fetch origin --prune
git switch dev
git pull --ff-only origin dev
git merge --ff-only origin/main
git push origin dev
```

Jika `dev` sudah memiliki commit baru atau fast-forward tidak memungkinkan, jangan memaksa dengan reset. Sinkronkan melalui Pull Request `main` → `dev` atau lakukan merge yang ditinjau secara sengaja.

## Hotfix Release

Hotfix dibuat dari `main`, masuk ke `main` melalui Pull Request, lalu disinkronkan kembali ke `dev`. Buat patch version baru bila hotfix dirilis sebagai release terpisah.

## After Release

- Periksa production deployment dan halaman penting.
- Pantau error dan issue setelah release.
- Pastikan tag sudah tersedia di remote.
- Sinkronkan `main` kembali ke `dev`.
- Siapkan milestone berikutnya.
