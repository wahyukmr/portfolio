---
title: "CookNify — Aplikasi Katalog Restoran"
summary: "Aplikasi katalog restoran dalam proyek edukasi, dengan peningkatan desain visual dan frontend secara mandiri, termasuk progressive loading dan dukungan offline di sisi browser."
featured: false
status: study-case
role: "Kontributor individu dalam proyek edukasi"
contribution: "Berkontribusi pada desain visual, struktur aplikasi, progressive loading, client-side rendering, dan automated testing di luar persyaratan awal tugas pembelajaran."
cover: "./cover.webp"
coverAlt: "Antarmuka katalog restoran ilustratif dengan pencarian, kartu restoran, dan indikator offline-ready; ini diagram penjelas, bukan tangkapan layar produk."
coverKind: diagram
tags: ["JavaScript", "Web Components", "IndexedDB", "Service Worker", "Playwright"]
demoUrl: "https://cooknify.netlify.app/"
repoUrl: "https://github.com/wahyukmr/CookNify__Catalog-Restaurant"
---

## Konteks dan Cakupan Proyek

CookNify adalah aplikasi katalog restoran yang dikembangkan dalam konteks program pembelajaran Dicoding. Aplikasi ini mengeksplorasi pengalaman penelusuran yang tetap berguna ketika akses jaringan terbatas. Dukungan offline-first merupakan arah teknis proyek, bukan klaim berdasarkan hasil pengukuran pengguna.

Aplikasi mencakup navigasi halaman berbasis hash, daftar dan detail restoran, daftar favorit, lazy loading halaman dan gambar, skeleton loading, serta dukungan offline melalui Service Worker dan IndexedDB.

## Kontribusi saya

Dalam proyek edukasi ini, saya mengerjakan desain visual dan struktur aplikasi secara mandiri, serta menambahkan beberapa peningkatan di luar tugas awal:

- Menyusun design system agar tampilan antarkomponen lebih konsisten.
- Mengimplementasikan client-side rendering untuk pengalaman aplikasi.
- Menambahkan progressive loading agar konten dapat ditampilkan secara bertahap.
- Mengerjakan automated testing untuk aplikasi.

Poin-poin ini menjelaskan kontribusi saya. Daftar fitur sebelumnya menggambarkan cakupan proyek secara keseluruhan dan bukan klaim bahwa semua bagian dikerjakan oleh saya sendiri.

## Pendekatan di sisi browser

Aplikasi menggunakan JavaScript ES modules, Web Components dan Shadow DOM, SCSS, serta build Webpack 5. Kemampuan browser yang digunakan mencakup IndexedDB untuk favorit lokal, Service Worker untuk caching offline, dan Intersection Observer untuk perilaku loading.

Repository mendokumentasikan integration test dengan Jest dan end-to-end test menggunakan Playwright. Jalur offline bergantung pada storage browser dan perilaku service worker; fitur ini bukan sinkronisasi data di sisi server.

![Diagram penjelas yang menunjukkan penelusuran restoran, favorit yang disimpan secara lokal, dan jalur offline melalui Service Worker.](/project-visuals/cooknify-offline-flow.webp)

## Cakupan dan batasan

Ini adalah proyek edukasi, bukan pekerjaan untuk klien. Versi yang dipublikasikan tersedia melalui tautan demo, tetapi saya tidak mengklaim penggunaan produksi, dampak bisnis, performa terukur, atau hasil pengguna yang telah divalidasi. Favorit disimpan di sisi browser dan tidak direpresentasikan sebagai data yang tersinkronisasi antarperangkat.
