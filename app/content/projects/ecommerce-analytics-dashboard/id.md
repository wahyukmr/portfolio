---
title: "E-commerce Analytics Dashboard"
summary: "Prototipe analitik frontend yang mengolah event e-commerce sintetis menjadi tampilan analisis performa produk, pendapatan, funnel, dan retensi."
featured: true
status: study-case
role: "Proyek mandiri · Implementasi frontend"
contribution: "Merancang dan mengimplementasikan prototipe frontend, termasuk pipeline data sintetis, koordinasi worker, penyimpanan event terindeks, proyeksi analitik, dan antarmuka dashboard."
cover: "./cover.webp"
coverAlt: "Monitor desktop 3D yang menampilkan dashboard analitik e-commerce dengan grafik dan ringkasan metrik."
coverKind: illustration
tags: ["React", "TypeScript", "Web Workers", "IndexedDB", "Vitest", "Playwright"]
repoUrl: "https://github.com/wahyukmr/ecommerce-analytics-dashboard"
---

## Konteks dan Hipotesis Masalah

Aktivitas e-commerce menghasilkan banyak event—tampilan produk, tindakan pada keranjang, checkout, hingga pembelian. Studi kasus ini mengeksplorasi bagaimana event tersebut dapat diolah menjadi tampilan yang membantu operator beralih dari metrik utama ke performa produk, perilaku funnel, dan pembelian berulang. Alur ini merupakan hipotesis produk dan engineering; belum divalidasi dengan merchant atau data toko nyata.

## Cakupan Produk

Prototipe menggunakan data event sintetis dan menyediakan:

- Preset dataset serta filter rentang tanggal, paket berlangganan, dan kategori produk.
- Metrik utama, tren pendapatan, engagement, funnel commerce berbasis milestone, performa produk, dan cohort retensi pembelian ulang.
- Dashboard progresif yang tetap dapat dilihat saat pembuatan event dan persiapan analitik masih berlangsung.

Antarmuka mengikuti urutan pembacaan analitik: overview, tren, customer journey, katalog, dan retensi. Penekanannya dibuat terukur, dengan loading/empty/error states yang jelas dan layout data responsif, bukan perubahan KPI spekulatif atau warna grafik dekoratif.

## Keputusan Engineering

Pembuatan event dialirkan per chunk dan dijalankan di Web Worker agar pekerjaan tersebut tidak membebani main UI thread. Analytics engine menormalisasi event masuk, menyimpannya ke repository, memperbarui index, lalu memasok incremental projections.

Antarmuka React menggunakan read model yang stabil melalui `useSyncExternalStore`. Selama persiapan data, jalur progresif membaca agregat yang telah dipelihara, bukan berulang kali melakukan query terhadap riwayat event mentah yang terus bertambah. Setelah persiapan selesai, jalur terfilter menggunakan indexed query untuk filter tanggal, paket, dan kategori. Dengan demikian, analytical state kumulatif terpisah dari proses filter di sisi pembacaan.

Retensi menggunakan cohort pembelian pertama dan jendela pembelian ulang pada hari ke-1, ke-7, dan ke-30. Jendela yang belum mencapai waktunya ditampilkan sebagai belum tersedia, bukan sebagai 0%.

IndexedDB menyimpan event yang telah dinormalisasi dan checkpoint. Proses pemulihan mengembalikan analytical state, membangun ulang index, lalu memutar ulang event setelah checkpoint. Ketika browser storage tidak tersedia atau operasi persistensi gagal, aplikasi beralih ke mode session-only dan menjelaskan bahwa data tidak akan bertahan setelah reload.

## Trade-off dan Batasan

Pipeline incremental, index, projection, dan jalur pemulihan memiliki lebih banyak bagian dibanding dashboard yang menghitung seluruh data langsung di komponen. Pendekatan ini membuat alur data lebih eksplisit untuk studi kasus ini, tetapi tetap membutuhkan pengujian kebenaran dan performa yang dapat diulang.

Ini adalah prototipe frontend tanpa integrasi backend, data merchant nyata, autentikasi, atau layanan multi-tenant. Dataset bersifat sintetis dan dashboard belum divalidasi dengan pengguna nyata. Tidak ada klaim angka performa; pengujian benchmark pada lingkungan yang representatif masih diperlukan sebelum membuat klaim skala atau kesiapan produksi.
