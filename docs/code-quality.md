# Code Quality

## Goals

Tooling kualitas kode bertujuan menjaga konsistensi dan menemukan masalah lebih awal. Setiap tool memiliki tanggung jawab berbeda:

- ESLint: correctness dan praktik JavaScript/TypeScript/React.
- Prettier: format kode dan dokumen.
- TypeScript: pemeriksaan tipe.
- Husky + lint-staged: pemeriksaan file yang di-stage sebelum commit.
- GitHub Actions: menjalankan pemeriksaan yang sama pada Pull Request.

ESLint dan Prettier dijalankan terpisah. `eslint-config-prettier` digunakan untuk menonaktifkan rule ESLint yang berkonflik dengan formatting Prettier.

## ESLint

Proyek menggunakan ESLint 9 dengan Flat Config melalui `eslint.config.ts`.

Cakupan konfigurasi yang direkomendasikan:

- ESLint recommended rules untuk JavaScript.
- `typescript-eslint` recommended rules untuk TypeScript.
- `eslint-plugin-react` untuk praktik React.
- `eslint-plugin-react-hooks` untuk aturan Hooks dan praktik React terkait.
- `eslint-plugin-jsx-a11y` untuk pemeriksaan accessibility JSX.
- `eslint-plugin-simple-import-sort` untuk pengurutan import/export.
- `eslint-plugin-unused-imports` untuk unused imports dan variables.
- `eslint-config-prettier` sebagai lapisan terakhir untuk menghindari konflik formatting.

Aturan `react/prop-types` dapat dinonaktifkan ketika props diperiksa melalui TypeScript. Jika konfigurasi ESLint diubah, jalankan `npm run lint` dan tinjau false positives sebelum menggabungkan perubahan.

## Prettier

Konfigurasi berada di `prettier.config.ts`. Preferensi format yang disepakati:

- `printWidth`: 80 untuk source code; Markdown memakai override `printWidth: 120`.
- `useTabs`: `true`.
- `semi`: `true`.
- `singleQuote`: `false`.
- `trailingComma`: `all`.
- `endOfLine`: `lf`.
- Gunakan `prettier-plugin-tailwindcss` untuk mengurutkan class Tailwind.

Untuk Tailwind CSS 4, plugin Prettier memakai `tailwindStylesheet: "./app/app.css"` yang menunjuk ke CSS entry point proyek.

Contoh opsi plugin:

```js
plugins: ["prettier-plugin-tailwindcss"],
tailwindStylesheet: "./app/app.css",
tailwindFunctions: ["clsx"],
```

`tailwindStylesheet` harus menunjuk pada file CSS yang memuat entry point dan konfigurasi/theme Tailwind CSS 4. Path dihitung relatif terhadap file konfigurasi Prettier.

`.prettierignore` sebaiknya mengecualikan dependency, build output, generated files, cache, dan lockfile. `package-lock.json` tidak perlu diformat oleh Prettier.

## TypeScript

- Gunakan `strict: true`.
- Pertahankan `noEmit: true` bila Vite/React Router yang menangani proses build.
- Gunakan `moduleResolution: "Bundler"` untuk workflow bundler.
- Pertahankan path alias `~/*` ke `./app/*` jika masih digunakan.
- Generated types React Router berada di `.react-router/`; folder tersebut tidak perlu disimpan di Git.
- `typecheck` harus menjalankan `react-router typegen` sebelum `tsc`.

Setiap perubahan `tsconfig.json` harus diuji dengan `npm run typecheck` dan production build.

## EditorConfig and VS Code

Tambahkan `.editorconfig` untuk menyamakan line endings dan indentasi di berbagai editor. Pengaturan VS Code yang disarankan:

- `editor.formatOnSave: true`.
- Prettier sebagai default formatter.
- ESLint `source.fixAll` sebagai code action saat diminta/disimpan sesuai preferensi editor.

Pastikan extension Prettier dan ESLint terpasang di VS Code. Pengaturan editor hanya membantu pengalaman lokal; CI tetap menjadi pemeriksaan bersama yang otoritatif.

## Husky and lint-staged

Husky menjalankan hook Git. lint-staged membatasi lint/format pada file yang sedang di-stage, sehingga commit tidak perlu memeriksa seluruh repository.

Target konfigurasi `lint-staged`:

```json
{
	"lint-staged": {
		"*.{js,mjs,cjs,jsx,ts,mts,cts,tsx}": ["eslint --fix", "prettier --write"],
		"*.{json,md,mdx,css,scss,html,yml,yaml}": ["prettier --write"]
	}
}
```

Script package:

```json
"prepare": "husky"
```

Isi `.husky/pre-commit`:

```sh
npx lint-staged
```

Instalasi awal:

```bash
npm install -D husky lint-staged
npx husky init
```

Setelah inisialisasi, verifikasi isi `.husky/pre-commit`; sesuaikan dengan perintah di atas jika file masih berisi contoh default.

## Recommended npm Scripts

Pastikan `package.json` menyediakan scripts berikut:

```json
{
	"scripts": {
		"typecheck": "react-router typegen && tsc",
		"lint": "eslint .",
		"lint:fix": "eslint . --fix",
		"format": "prettier . --write",
		"format:check": "prettier . --check",
		"test": "node --experimental-strip-types --test tests/project-content.test.mjs",
		"preinstall": "node scripts/verify-toolchain.mjs",
		"build": "node scripts/verify-toolchain.mjs && react-router build && node scripts/verify-static-output.mjs",
		"check": "node scripts/verify-toolchain.mjs && npm run typecheck && npm test && npm run lint && npm run format:check && npm run build"
	}
}
```

Script aktual di `package.json` juga memeriksa versi Node/npm sebelum instalasi, check, dan build; menjalankan test parser konten; lalu memverifikasi hasil static build. Jangan menghapus pemeriksaan tersebut karena ia menjadi quality gate untuk toolchain, prerender, dan 404.

## Daily Usage

```bash
# Fix lint issues that can be auto-fixed
npm run lint:fix

# Format the project
npm run format

# Run all checks
npm run check
```

Sebelum commit, stage hanya perubahan yang dimaksud. Husky menjalankan lint-staged pada file staged. Sebelum Pull Request, jalankan `npm run check` untuk memastikan seluruh proyek lolos pemeriksaan.

## Notes

- lint-staged tidak menggantikan full-project lint/typecheck/build.
- Jangan mengabaikan warning/error tanpa memahami dampaknya.
- Jika menambah format file baru, evaluasi apakah file tersebut perlu dimasukkan ke Prettier dan lint-staged.
- Jika menambah rule ESLint yang memerlukan type information, evaluasi biaya performa dan kebutuhan konfigurasi typed linting terlebih dahulu.

## Version Compatibility Notes

- ESLint 9 masih digunakan sebagai compatibility hold karena plugin React dan JSX accessibility pada baseline ini belum dimigrasikan bersama ke ESLint 10. ESLint 9 sudah berada di luar masa dukungan upstream; jadwalkan migrasi plugin dan ESLint major sebagai pekerjaan terpisah, jangan menaikkan major tanpa menguji peer compatibility.
- `@types/node` dipatok ke major 24 (`24.19.4`) agar sejalan dengan runtime Node.js 24. Lockfile juga menggunakan `undici-types` `7.24.6`, sesuai rentang dependency paket tersebut.
- TypeScript 6.0.x dipertahankan sampai parser TypeScript dan seluruh plugin tooling menyatakan dukungan terhadap TypeScript 7.
