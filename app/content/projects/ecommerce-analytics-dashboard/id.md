---
title: "E-commerce Analytics Dashboard"
summary: "Prototipe analitik frontend yang mengolah event e-commerce sintetis menjadi tampilan analisis performa produk, pendapatan, funnel, dan retensi."
featured: true
status: study-case
role: "Proyek mandiri · Implementasi frontend"
contribution: "Merancang dan mengimplementasikan prototipe frontend, termasuk pipeline data sintetis, koordinasi worker, penyimpanan event terindeks, proyeksi analitik, dan antarmuka dashboard."
cover: "./cover.webp"
coverAlt: "Diagram proyek ilustratif yang menunjukkan input event sintetis, pemrosesan worker, penyimpanan IndexedDB, dan proyeksi analitik; bukan tangkapan layar dashboard yang berjalan."
coverKind: diagram
tags: ["React", "TypeScript", "Web Workers", "IndexedDB", "Vitest", "Playwright"]
repoUrl: "https://github.com/wahyukmr/ecommerce-analytics-dashboard"
---

## Pertanyaan di balik prototipe

Aktivitas e-commerce menghasilkan aliran event: tampilan produk, tindakan pada keranjang, checkout, pembelian, hingga pembelian ulang. Studi kasus ini mengeksplorasi satu pertanyaan engineering: bagaimana antarmuka berbasis browser mengubah aliran tersebut menjadi rangkaian tampilan analitik tanpa membuat interface menunggu seluruh dataset selesai diproses?

Proyek ini merupakan hipotesis produk dan engineering. Proyek belum divalidasi dengan merchant, belum terhubung ke toko nyata, dan belum diukur menggunakan workload produksi.

## Cakupan Produk

Prototipe menggunakan data event sintetis dan menyediakan:

- Preset dataset serta filter rentang tanggal, paket berlangganan, dan kategori produk.
- Metrik utama, tren pendapatan, engagement, funnel commerce berbasis milestone, performa produk, dan cohort retensi pembelian ulang.
- Dashboard progresif yang tetap dapat dilihat saat pembuatan event dan persiapan analitik masih berlangsung.

Antarmuka mengikuti urutan pembacaan yang disengaja: overview, tren, customer journey, katalog, lalu retensi. Loading, empty, unavailable, dan error states ditampilkan secara eksplisit agar data yang belum lengkap tidak terlihat seperti hasil final.

## Bagaimana data diproses

Pembuatan event dialirkan per chunk dan dijalankan di Web Worker agar pekerjaan generasi data tidak membebani main UI thread. Analytics engine menormalisasi event masuk, menyimpannya ke repository, memperbarui index, lalu memasok incremental projections.

Antarmuka React menggunakan read model yang stabil melalui `useSyncExternalStore`. Selama persiapan data, jalur progresif membaca agregat yang telah dipelihara, bukan berulang kali melakukan query terhadap riwayat event mentah yang terus bertambah. Setelah persiapan selesai, jalur terfilter menggunakan indexed query untuk filter tanggal, paket, dan kategori.

![Diagram arsitektur dari pembuatan event sintetis melalui worker dan IndexedDB hingga proyeksi analitik.](/project-visuals/ecommerce-analytics-flow.webp)

## Keputusan yang penting

### Memisahkan state kumulatif dari pembacaan terfilter

Proyek memisahkan analytical state yang dipelihara dari proses filtering di sisi pembacaan. Ini memungkinkan pengalaman progresif tanpa menghitung ulang seluruh riwayat event mentah pada setiap pembaruan interface.

### Tidak mengubah data yang belum tersedia menjadi nol

Retensi menggunakan cohort pembelian pertama dan jendela pembelian ulang pada hari ke-1, ke-7, dan ke-30. Jendela yang belum mencapai waktunya ditampilkan sebagai belum tersedia, bukan sebagai 0%. Perbedaan ini penting karena periode observasi yang belum matang bukan bukti bahwa retensi bernilai nol.

### Memulihkan state browser secara terencana

IndexedDB menyimpan event yang telah dinormalisasi dan checkpoint. Proses pemulihan mengembalikan analytical state, membangun ulang index, lalu memutar ulang event setelah checkpoint. Ketika browser storage tidak tersedia atau operasi persistensi gagal, prototipe beralih ke mode session-only dan menjelaskan bahwa data tidak akan bertahan setelah reload.

## Trade-off dan batasan

Pipeline incremental, index, projection, dan jalur pemulihan memiliki lebih banyak bagian dibanding dashboard yang menghitung seluruh data langsung di komponen. Pendekatan ini membuat alur data lebih eksplisit untuk studi kasus ini, tetapi tetap membutuhkan pengujian kebenaran dan performa yang dapat diulang.

Ini adalah prototipe frontend tanpa integrasi backend, data merchant nyata, autentikasi, atau layanan multi-tenant. Dataset bersifat sintetis dan dashboard belum divalidasi dengan pengguna nyata. Tidak ada klaim angka performa atau skala; pengujian benchmark pada lingkungan yang representatif masih diperlukan sebelum membuat klaim tersebut.
